# Arabic reread: verdict of the Head of Arabic

I read every line on the list, beside its English. I did not hear any line spoken and did not run the tests. I read the safety tests, and the safety corrections below are written to fit their rules.

## 1. Faults, most serious first

LINE | supabase/functions/_shared/tutor/safety.ts (ar, g2-3, tell) | الأفضل إخبار المعلمة أو الجدة أو شخص كبير آخر موثوق به، ثم شخص آخر، حتى تأتي المساعدة. | "until help comes" promises that help will come; the English says only "keep telling until someone helps" | الأفضل إخبار المعلمة أو الجدة أو شخص كبير آخر موثوق به، وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر.
LINE | supabase/functions/_shared/tutor/safety.ts (ar, g2-3, notYourFault) | شكرًا على هذا الكلام، وما حدث ليس ذنبكْ. | «ك» addresses the child; the sukun is only a request, and a voice may ignore it and say ذنبَكَ or ذنبَكِ | شكرًا على هذا الكلام، وما حدث ليس ذنب مَن يحكي.
LINE | supabase/functions/_shared/tutor/safety.ts (ar, g4-5, notYourFault) | شكرًا على هذا الكلام. إنه مهم، وما حدث ليس ذنبكْ. | same fault | شكرًا على هذا الكلام. إنه مهم، وما حدث ليس ذنب مَن يحكي.
LINE | supabase/functions/_shared/tutor/safety.ts (ar, g6-8, notYourFault) | شكرًا على هذا الكلام. يبدو الأمر صعبًا حقًّا، وما حدث ليس ذنبكْ. | same fault | شكرًا على هذا الكلام. يبدو الأمر صعبًا حقًّا، وما حدث ليس ذنب مَن يحكي.
LINE | supabase/functions/_shared/tutor/safety.ts (ar, g6-8, tell) | الأفضل الآن إخبار شخص بالغ موثوق به، حتى لو كان نائمًا. ليس شرطًا أن يكون أحد الوالدين: معلمة أو معلم، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد شخص، فالأفضل إخبار شخص آخر. | after the colon, the list reads as an explanation of "one of the parents"; «وإن لم يساعد شخص» does not say which person | الأفضل الآن إخبار شخص بالغ موثوق به، حتى لو كان نائمًا. ليس شرطًا أن يكون أحد الوالدين، فقد يكون معلمة أو معلمًا، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر.
LINE | supabase/functions/_shared/tutor/safety.ts (ar, g4-5, tell) | الأفضل الآن إخبار شخص كبير موثوق به، حتى لو كان نائمًا، مثل معلمة أو معلم، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد شخص، فالأفضل إخبار شخص آخر. | reads as "asleep, like a teacher"; «وإن لم يساعد شخص» does not say which person | الأفضل الآن إخبار شخص كبير موثوق به، حتى لو كان نائمًا: معلمة أو معلم، أو الجد أو الجدة، أو الأخصائي الاجتماعي في المدرسة. وإن لم يساعد هذا الشخص، فالأفضل إخبار شخص آخر.
LINE | src/lib/words/ar.ts (meet.say.privacyOlder) | عن الخصوصية باختصار. الوالدان يريان التقدّم في الدروس، لا الكلام الذي يدور بيننا. أنا برنامج كمبيوتر، فإذا كان أحد يؤذيك أو كان هناك خطر، فلا أستطيع أن أجلب المساعدة. الأفضل إخبار شخص بالغ موثوق به، وليس شرطًا أن يكون أحد الوالدين. | «يؤذيك» is spoken aloud in mid-sentence, so the voice must choose boy or girl | عن الخصوصية باختصار. الوالدان يريان التقدّم في الدروس، لا الكلام الذي يدور بيننا. أنا برنامج كمبيوتر، فإذا حدث أذى أو كان هناك خطر، فلا أستطيع أن أجلب المساعدة. الأفضل إخبار شخص بالغ موثوق به، وليس شرطًا أن يكون أحد الوالدين.
LINE | src/lib/words/ar.ts (meet.say.privacy, not changed tonight) | كلمة سريعة عن الخصوصية. الأسرة ترى ما تعلّمناه، ولا ترى الكلام الذي يدور بيننا. أنا برنامج كمبيوتر، فإذا كان أحد يؤذيك، أو كان هناك شيء مخيف، فلا أستطيع أن أجلب المساعدة. الأفضل إخبار شخص كبير موثوق به، فهو يستطيع المساعدة. | same «يؤذيك» fault, for the youngest | كلمة سريعة عن الخصوصية. الأسرة ترى ما تعلّمناه، ولا ترى الكلام الذي يدور بيننا. أنا برنامج كمبيوتر، فإذا حدث أذى، أو كان هناك شيء مخيف، فلا أستطيع أن أجلب المساعدة. الأفضل إخبار شخص كبير موثوق به، فهو يستطيع المساعدة.
LINE | src/lib/words/ar.ts (meet.say.helloOlder) | مرحبًا، أنا إيكو، معلّم على الكمبيوتر. كتب الذكاء الاصطناعي دروسي قبل أن نبدأ. لن أقدّم الإجابات جاهزة، لكني سأساعد في الوصول إليها. هل اسمك {{name}}؟ | «اسمك» is spoken as اسمُكَ or اسمُكِ; «معلّم على الكمبيوتر» can mean a human teacher working on a computer | مرحبًا، أنا إيكو، برنامج كمبيوتر للتعليم. كتب الذكاء الاصطناعي دروسي قبل أن نبدأ. لن أقدّم الإجابات جاهزة، لكني سأساعد في الوصول إليها. الاسم المكتوب هنا هو {{name}}. هل هذا صحيح؟
LINE | src/lib/words/ar.ts (meet.say.hello, not changed tonight) | مرحبًا! أنا إيكو، برنامج كمبيوتر للمساعدة في المذاكرة. لن أقدّم الإجابات جاهزة، لكني سأساعد في الوصول إليها. هل اسمك {{name}}؟ | same «اسمك» fault | مرحبًا! أنا إيكو، برنامج كمبيوتر للمساعدة في المذاكرة. لن أقدّم الإجابات جاهزة، لكني سأساعد في الوصول إليها. الاسم المكتوب هنا هو {{name}}. هل هذا صحيح؟
LINE | src/lib/words/ar.ts (lesson.check, not changed tonight) | تحقّق | a command to a boy | فحص الإجابة
LINE | src/lib/words/ar.ts (setup.subjects.religionNote) | اختياري. يمكن اختيار كتاب التربية الدينية المستخدم في المدرسة، أو لا هذه ولا تلك. يبقى هذا الاختيار على هذا الهاتف فقط. | «هذه» and «تلك» are feminine but the noun before them is «كتاب», and no pair has been named | اختياري. يمكن اختيار كتاب التربية الدينية المستخدم في المدرسة، أو عدم اختيار أي كتاب. يبقى هذا الاختيار على هذا الهاتف فقط.
LINE | src/lib/words/ar.ts (parents.aloneNote) | دون مساعدة تعني إجابة صحيحة من أول مرة وبلا تلميح. وعند عرض الإجابات للاختيار قد يكون بعضها تخمينًا. | the quoted term needs quotation marks; «بعضها» points to the choices on the screen, not to the child's answers | «دون مساعدة» تعني إجابة صحيحة من أول مرة وبلا تلميح. وعند عرض الإجابات للاختيار، قد تكون الإجابة الصحيحة مجرد تخمين.
LINE | src/lib/words/ar.ts (setup.lookAroundWhy) | يفتح التطبيق بملف طفل افتراضي في Grade 5. ليس للأطفال. | English words inside an Arabic sentence | يفتح التطبيق بملف طفل افتراضي في الصف الخامس. ليس للأطفال.

All other lines on the list, including every changed line in src/lesson/lines.ts, are correct, neutral and close enough to their English.

On «ليس خطأ من أي طفل»: I advise against it. This script also answers bullying, where the one doing harm may be a child, so it would clear the bully too. «ليس ذنب مَن يحكي» clears only the one who speaks. The fatha on «مَن» stops a voice reading it as «مِن».

The same safety lines are copied in docs/safety/distress-script.md, and the comments in safety.ts explain «ذنبكْ». Both need to follow the corrections.

## 2. Safety verdict

SAFETY ARABIC | fit to show a grown-up tester tonight: NO | As written, it hints that help will come (grades 2 to 3), may be voiced as to a boy or to a girl («ذنبكْ»), and has two muddled "who to tell" lines. Once the six safety.ts corrections above are pasted in: YES, for grown-ups only.

## 3. For the human Arabic specialist

- «الأفضل إخبار...» was my own wording. It is softer than "Please tell" and may sound optional to a child of seven. Find a stronger neutral form.
- «ليس ذنب مَن يحكي» is neutral but indirect. Will a child of seven understand that it means them?
- «لا أستطيع أن أحفظ هذا الكلام»: «أحفظ» can mean keep safe, keep secret or memorise. The grades 2 to 3 secret line is also long.
- Grades 4 to 5: the English says "It took courage", the Arabic says «إنه مهم». Choose one meaning.
- «موثوق به» and «لم يُبلَّغ أحد» are heavy for primary children. Are there simpler neutral words?
- Listen to every safety line on real phones, especially «مَن يحكي» and «يُبلَّغ».

Dr. Fathy Abdel-Aziz, Head of Department, Arabic
read on 24 December 2026
