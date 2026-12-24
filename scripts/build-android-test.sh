#!/usr/bin/env bash
# Builds an Android test app (an .apk file) that installs straight onto a phone,
# with no app store and no Expo account. For grown-up testers only.
#
#   bash scripts/build-android-test.sh
#
# The file comes out at android/app/build/outputs/apk/release/app-release.apk.
# It is signed with the throwaway debug key, so it is NOT a store build.
# The first run downloads about 3 GB and takes about 15 minutes. Later runs take a few.
#
# Needs: Node 22, Java 17 or newer, curl, unzip. Works on Linux.
set -euo pipefail
cd "$(dirname "$0")/.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
SDKMANAGER="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"

# 1. Android's build kit, once.
if [ ! -x "$SDKMANAGER" ]; then
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  tmp="$(mktemp -d)"
  latest="$(curl -fsS https://dl.google.com/android/repository/repository2-3.xml | grep -o 'commandlinetools-linux-[0-9]*_latest.zip' | sort -t- -k3 -n -u | tail -1)"
  curl -fsS -o "$tmp/tools.zip" "https://dl.google.com/android/repository/$latest"
  unzip -q "$tmp/tools.zip" -d "$ANDROID_HOME/cmdline-tools"
  mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
  rm -rf "$tmp"
fi
# The versions React Native asks for are in node_modules/react-native/gradle/libs.versions.toml.
yes | "$SDKMANAGER" --licenses > /dev/null 2>&1 || true
"$SDKMANAGER" "platform-tools" "platforms;android-37.0" "build-tools;37.0.0" "ndk;27.1.12297006" "cmake;3.22.1" > /dev/null

# 2. Maven Central answers "429 Too Many Requests" to shared cloud machines.
#    Google hosts an official mirror of it, so the build reads from there first.
#    The Gradle plugin portal forwards to Maven Central too, so the mirror goes in front of it as well.
mkdir -p "$HOME/.gradle/init.d"
cat > "$HOME/.gradle/init.d/central-mirror.gradle" <<'EOF'
def MIRROR = 'https://maven-central.storage-download.googleapis.com/maven2/'
def swap = { repos ->
  repos.all { repo ->
    if (repo instanceof MavenArtifactRepository) {
      def u = repo.url?.toString() ?: ''
      if (u.startsWith('https://repo.maven.apache.org/maven2') || u.startsWith('https://repo1.maven.org/maven2')) repo.url = uri(MIRROR)
    }
  }
}
def mirrorFirst = { repos ->
  if (repos.findByName('centralMirror') == null) {
    def r = repos.maven { name = 'centralMirror'; url = uri(MIRROR) }
    repos.remove(r)
    repos.addFirst(r)
  }
}
beforeSettings { settings ->
  mirrorFirst(settings.pluginManagement.repositories)
  // Keeps the default: without it, naming any repository here drops the portal.
  settings.pluginManagement.repositories.gradlePluginPortal()
  swap(settings.pluginManagement.repositories)
  swap(settings.dependencyResolutionManagement.repositories)
  mirrorFirst(settings.buildscript.repositories)
  swap(settings.buildscript.repositories)
}
allprojects { project ->
  mirrorFirst(project.buildscript.repositories)
  swap(project.buildscript.repositories)
  swap(project.repositories)
}
EOF

# 3. The Android project is generated, never kept in git. Generating it rewrites
#    two lines of package.json, which are put back.
CI=1 npx expo prebuild --platform android --no-install
git checkout package.json

# 4. Build for real phones: 64-bit and older 32-bit ones.
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures="${ANDROID_ABIS:-arm64-v8a,armeabi-v7a}" --no-daemon --console=plain \
  -Dorg.gradle.jvmargs="-Xmx5g -XX:MaxMetaspaceSize=1g"
echo
echo "Done: $(pwd)/app/build/outputs/apk/release/app-release.apk"
