import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CastResult } from '../engine/meihua';
import type { Reading } from '../data/reading';
import type { AiResult } from '../interpreter/types';

export interface FaceResultData {
  items: { lead: string; id: string; text: string; src: string; advice: string; generic?: boolean }[];
  answers: Record<number, number>;
  skippedCount: number;
  answered: number;
  ts: number;
}

export interface RecordItem {
  id: string;
  type: '面相' | '卦象';
  title: string;
  summary: string;
  ts: number;
  due: number | null;
  dueDays?: number;
  feedback?: string | null;
  feedbackNote?: string;
  face?: FaceResultData;
  cast?: CastResult;
  reading?: Reading;
  /** AI 辅助表达结果：仅用户主动点击生成后，随记录一并保存在本机；不进分享卡/分享文案 */
  ai?: AiResult;
}

export interface CastDraft {
  method: 'time' | 'report' | 'number' | null;
  time: number;
  report: [number | null, number | null];
  numbers: [number | null, number | null];
  topic: string;
  matter: string;
  result: CastResult | null;
}

export type ViewName =
  | 'home' | 'faceIntro' | 'faceQuiz' | 'faceResult'
  | 'castGate' | 'castPick' | 'castTime' | 'castReport' | 'castNumber'
  | 'hexResult' | 'records' | 'recordDetail' | 'about'
  | 'yearIntro' | 'yearNow' | 'yearTerms' | 'yearReview';

/** 记录回看的返回目标（不持久化）：从「我的记录」进 → 回记录页；从「年度复盘」进 → 回年度复盘 */
export type RecBack = 'records' | 'yearReview';

interface State {
  view: ViewName;
  tab: 'home' | 'records' | 'about';
  ageAck: boolean;
  quiz: { idx: number; answers: Record<number, number>; started: boolean };
  faceResult: FaceResultData | null;
  cast: CastDraft;
  castGateAck: boolean;
  currentRec: string | null;
  recBack: RecBack;
  savedCast: boolean;
  /** 当前卦象结果来自分享深链（#hex=卦序.动爻）——不持久化；此时不显示「生成分享卡」（不可二次转发），主按钮为「我也起一卦」。 */
  shared: boolean;
  records: RecordItem[];

  setView: (v: ViewName) => void;
  setAgeAck: (v: boolean) => void;
  startQuiz: () => void;
  resetQuiz: () => void;
  answerQuestion: (oi: number) => void;
  skipQuestion: () => void;
  unskipQuestion: () => void;
  prevQuestion: () => void;
  nextQuestion: () => boolean;
  finishQuiz: (payload: FaceResultData) => void;
  setCastGateAck: (v: boolean) => void;
  setMatter: (v: string) => void;
  setTopic: (v: string) => void;
  setCastResult: (r: CastResult | null) => void;
  setReportNum: (i: 0 | 1, v: number | null) => void;
  setCastNum: (i: 0 | 1, v: number | null) => void;
  setCastTime: (ts: number) => void;
  addFaceRecord: (r: RecordItem) => void;
  addCastRecord: (r: RecordItem) => void;
  setSavedCast: (v: boolean) => void;
  setShared: (v: boolean) => void;
  setDue: (recId: string, days: number) => void;
  setFeedback: (recId: string, val: string) => void;
  setFeedbackNote: (recId: string, note: string) => void;
  deleteRecord: (id: string) => void;
  clearRecords: () => void;
  setCurrentRec: (id: string | null) => void;
  setRecBack: (v: RecBack) => void;
  resetAll: () => void;
}

const freshQuiz = () => ({ idx: 0, answers: {} as Record<number, number>, started: false });
const freshCast = (): CastDraft => ({
  method: null, time: Date.now(), report: [null, null], numbers: [null, null], topic: '工作', matter: '', result: null
});

export const useStore = create<State>()(
  persist(
    (set) => ({
      view: 'home',
      tab: 'home',
      ageAck: false,
      quiz: freshQuiz(),
      faceResult: null,
      cast: freshCast(),
      castGateAck: false,
      currentRec: null,
      recBack: 'records',
      savedCast: false,
      shared: false,
      records: [],

      setView: (v) => set((s) => ({
        view: v,
        currentRec: v === 'recordDetail' ? s.currentRec : null,
        tab: v === 'home' || v === 'records' || v === 'about' ? v : s.tab
      })),
      setAgeAck: (v) => set({ ageAck: v }),

      startQuiz: () => set((s) => {
        let quiz = { ...s.quiz, started: true };
        if (Object.keys(quiz.answers).length >= 15) quiz = { idx: 0, answers: {}, started: true };
        let next = 14;
        for (let i = 0; i < 15; i++) { if (!(i in quiz.answers)) { next = i; break; } }
        quiz.idx = next;
        return { quiz, view: 'faceQuiz' as ViewName };
      }),
      resetQuiz: () => set({ quiz: freshQuiz() }),
      answerQuestion: (oi) => set((s) => {
        const answers = { ...s.quiz.answers, [s.quiz.idx]: oi };
        const idx = s.quiz.idx < 14 ? s.quiz.idx + 1 : s.quiz.idx;
        return { quiz: { ...s.quiz, answers, idx } };
      }),
      skipQuestion: () => set((s) => {
        const answers = { ...s.quiz.answers, [s.quiz.idx]: -1 };
        const idx = s.quiz.idx < 14 ? s.quiz.idx + 1 : s.quiz.idx;
        return { quiz: { ...s.quiz, answers, idx } };
      }),
      unskipQuestion: () => set((s) => {
        const answers = { ...s.quiz.answers };
        delete answers[s.quiz.idx];
        return { quiz: { ...s.quiz, answers } };
      }),
      prevQuestion: () => set((s) => ({ quiz: { ...s.quiz, idx: Math.max(0, s.quiz.idx - 1) } })),
      nextQuestion: () => {
        const s = useStore.getState();
        if (!(s.quiz.idx in s.quiz.answers)) return false;
        if (s.quiz.idx < 14) { set({ quiz: { ...s.quiz, idx: s.quiz.idx + 1 } }); return true; }
        return true;
      },
      finishQuiz: (payload) => set((s) => ({
        faceResult: payload,
        quiz: { ...s.quiz, started: false },
        view: 'faceResult' as ViewName
      })),

      setCastGateAck: (v) => set({ castGateAck: v }),
      setMatter: (v) => set((s) => ({ cast: { ...s.cast, matter: v } })),
      setTopic: (v) => set((s) => ({ cast: { ...s.cast, topic: v } })),
      setCastResult: (r) => set((s) => ({ cast: { ...s.cast, result: r }, shared: false })),
      setReportNum: (i, v) => set((s) => {
        const report = [...s.cast.report] as CastDraft['report'];
        report[i] = v;
        return { cast: { ...s.cast, report } };
      }),
      setCastNum: (i, v) => set((s) => {
        const numbers = [...s.cast.numbers] as CastDraft['numbers'];
        numbers[i] = v;
        return { cast: { ...s.cast, numbers } };
      }),
      setCastTime: (ts) => set((s) => ({ cast: { ...s.cast, time: ts } })),

      addFaceRecord: (r) => set((s) => ({ records: [r, ...s.records] })),
      addCastRecord: (r) => set((s) => ({ records: [r, ...s.records], savedCast: true })),
      setSavedCast: (v) => set({ savedCast: v }),
      setShared: (v) => set({ shared: v }),
      setDue: (recId, days) => set((s) => ({
        records: s.records.map((r) => r.id === recId
          ? { ...r, due: days ? Date.now() + days * 24 * 3600 * 1000 : null, dueDays: days || undefined }
          : r)
      })),
      setFeedback: (recId, val) => set((s) => ({
        records: s.records.map((r) => r.id === recId ? { ...r, feedback: val } : r)
      })),
      setFeedbackNote: (recId, note) => set((s) => ({
        records: s.records.map((r) => r.id === recId ? { ...r, feedbackNote: note } : r)
      })),
      deleteRecord: (id) => set((s) => ({ records: s.records.filter((r) => r.id !== id) })),
      clearRecords: () => set({ records: [] }),
      setCurrentRec: (id) => set({ currentRec: id }),
      setRecBack: (v) => set({ recBack: v }),
      resetAll: () => set({
        records: [], quiz: freshQuiz(), faceResult: null, cast: freshCast(),
        castGateAck: false, currentRec: null, recBack: 'records', savedCast: false, shared: false, ageAck: false, view: 'home', tab: 'home'
      })
    }),
    {
      name: 'wenxiang.v2',
      // 业务数据（records / quiz / faceResult / savedCast）才持久化；
      // 视图、年龄确认、所问之事(matter)、诚心确认(castGateAck)、结果(result) 都不持久化
      // 用户反馈：起卦前"所问之事"被缓存成"永远是这件事"不合理 → 每次都要重填
      partialize: (s) => {
        // 当前起卦草稿（含所问之事、所选话题、三种方式各自的输入）一律不持久化：
        // 每次起卦都重新填写，不把上一次的输入残留在本机存储里。
        // 仅保留「业务数据」——记录、问卷进度、面相结果、已保存标记，以及记录里的卦象与解读。
        return {
          records: s.records,
          quiz: s.quiz,
          faceResult: s.faceResult,
          savedCast: s.savedCast,
        };
      }
    }
  )
);

export const countDue = (records: RecordItem[], now = Date.now()) =>
  records.filter((r) => r.due && r.due <= now && !r.feedback).length;
