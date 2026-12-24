import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { gradeLabel } from '../catalog/catalog';
import type { GuidedLesson, System } from '../lesson/types';

/** The names screens use for grades and subjects, in the app's language. */
export function useNames() {
  const { t } = useTranslation();
  /** The grade's own name in its school system. Only the national names change with the app's language. */
  const gradeName = useCallback((system: System, grade: number) => t(`grade.${system}.${grade}`, { defaultValue: gradeLabel(system, grade) }), [t]);
  /** The same, short enough for a small button. */
  const gradeChip = useCallback((system: System, grade: number) => t(`gradeChip.${system}.${grade}`, { defaultValue: gradeLabel(system, grade) }), [t]);
  const subjectName = useCallback((subject: string) => t(`subject.${subject}`, { defaultValue: subject }), [t]);
  /** Said wherever a lesson comes from a lower grade than the child's own. */
  const lowerGrade = useCallback(
    (child: { system: System; grade: number }, lesson: Pick<GuidedLesson, 'grade'>) =>
      lesson.grade < child.grade ? t('app.lowerGrade', { grade: gradeName(child.system, lesson.grade) }) : undefined,
    [t, gradeName],
  );
  return { gradeName, gradeChip, subjectName, lowerGrade };
}
