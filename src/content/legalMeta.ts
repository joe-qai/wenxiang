// 隐私与协议：标签等极小元数据单独放这里，供首屏级组件（关于页、弹窗标题）静态引用；
// 大段协议正文留在 legal.ts，按需懒加载（P0-PF-01 入口拆包）。
export type LegalDocKey = 'privacy' | 'terms' | 'pipia';

export const LEGAL_LABELS: Array<{ key: LegalDocKey; label: string }> = [
  { key: 'privacy', label: '隐私政策' },
  { key: 'terms', label: '用户协议' },
  { key: 'pipia', label: '个人信息影响评估' },
];
