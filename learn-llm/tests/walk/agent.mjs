// agent「ツールとエージェント」のめあてを済ませる手順 (tests/walk.mjs が使う)
const said = (t) => t.until(".card-result p", 8000);
export default {
  loop: {
    deliver: async (t) => { // ノートを見る依頼と、薬を送る依頼を、続けて通す
      for (let i = 0; i < 2; i++) { await t.until(".l-agent-btns .f-push:not(:disabled)", 8000); await t.tap(".l-agent-btns .f-push", 0); await t.wait(400); }
      await said(t);
    },
    refuse: async (t) => { await t.until(".l-agent-btns .f-push:not(:disabled)", 8000); await t.tap(".l-agent-btns .f-push", 1); await said(t); },
  },
  pile: { // 160件を書き終えるまで待ってから、柱を押す
    half: async (t) => { await t.until(".f-agent-pile[data-done]", 180000); await t.tap("button.l-agent-pillar", 1); await t.tap("button.l-agent-pillar", 4); },
    fix: async (t) => { await t.tap("button.l-agent-pillar:visible", 1); await said(t); },
    useless: async (t) => { await t.tap("button.l-agent-pillar:visible", 0); await said(t); },
  },
  inject: {
    turn: async (t) => { await t.tap(".l-agent-stick", 1); await said(t); },
    swap: async (t) => { await t.until(".f-agent-inject[data-done]", 180000); await t.tap(".l-agent-stick", 0); await t.wait(1800); },
    fence: async (t) => { await t.until(".f-agent-inject[data-done]", 180000); await t.tap(".l-agent-wall"); await said(t); }, // 256件を試し終えるまで待つ
  },
  limit: { // 「ページを開く」を外し、つぎに、返事に要らない口もふさぐ (押すたびに 自動 → 確認 → なし)
    safe: async (t) => { await t.tap(".l-agent-tool", 4); await t.tap(".l-agent-tool", 4); await said(t); },
    few: async (t) => { for (const i of [3, 5, 6]) await t.tap(".l-agent-tool", i); await said(t); },
  },
};
