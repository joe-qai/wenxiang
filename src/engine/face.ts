import { QUESTIONS, FACE_RULES, GENERIC_ITEM } from '../data/face';

export interface FaceResultData {
  items: { lead: string; id: string; text: string; src: string; advice: string; generic?: boolean }[];
  answers: Record<number, number>;
  skippedCount: number;
  answered: number;
  ts: number;
}

export function faceCounts(answers: Record<number, number>) {
  const answered = QUESTIONS.filter((_, i) => (answers[i] ?? -1) >= 0).length;
  const skipped = Object.values(answers).filter((v) => v === -1).length;
  return { answered, skipped };
}

export function computeFace(answers: Record<number, number>): FaceResultData {
  const picked = (i: number) => {
    const v = answers[i];
    return v !== undefined && v >= 0 ? v : undefined;
  };
  const items: FaceResultData['items'] = [];
  const add = (rule: { id: string; text: string; src: string; advice: string } | undefined, lead: string) => {
    if (rule) items.push({ lead, ...rule });
  };
  const answerText = (i: number) => {
    const p = picked(i);
    return p !== undefined ? QUESTIONS[i].o[p] : null;
  };
  const t = picked(0);
  if (t === 0) add(FACE_RULES['三停上停'], `三停以${answerText(0)}为主：`);
  else if (t === 1) add(FACE_RULES['三停中停'], `三停以${answerText(0)}为主：`);
  else if (t === 2) add(FACE_RULES['三停下停'], `三停以${answerText(0)}为主：`);
  const f = picked(1);
  if (f === 0) add(FACE_RULES['脸型圆'], '脸型：');
  else if (f === 1) add(FACE_RULES['脸型方'], '脸型：');
  else if (f === 2) add(FACE_RULES['脸型长'], '脸型：');
  else if (f === 3) add(FACE_RULES['脸型鹅蛋'], '脸型：');
  if (picked(5) === 0) add(FACE_RULES['眉眼清疏'], '眉：');
  if (picked(12) === 0) add(FACE_RULES['神态从容'], '整体神态：');
  else if (picked(12) === 3) add(FACE_RULES['目光平和'], '整体神态：');
  if (items.length === 0) items.push({ ...GENERIC_ITEM, generic: true });
  const c = faceCounts(answers);
  return { items, answers, skippedCount: c.skipped, answered: c.answered, ts: Date.now() };
}
