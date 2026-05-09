import type { AiGeneratePanelConfig, WorkEditorDocument } from "@/types/workEditor";

export const AI_GENERATE_PANEL_CONFIG: AiGeneratePanelConfig = {
  title: "AI写作(一般用于章节正文写作)",
  tutorialLabel: "新手教程",
  advancedLabel: "高级功能",
  advancedDescription:
    "通过提供角色、词条、关联知识等元数据，能够有效提高 AI 创作内容的质量和相关性",
  modelLabel: "AI模型",
  modelOptions: [
    { id: "free", label: "氛围版" },
    { id: "classic", label: "细腻版" },
    { id: "stable", label: "稳健版" },
  ],
  plotLabel: "本章剧情",
  plotShortcutHint: "按 Alt+K/Command+K 或",
  quickInputLabel: "点这里",
  plotPlaceholder: "在这里输入你的剧情片段或者细纲",
  plotRequiredMessage: "请输入本章剧情",
  plotCharacterCountLabel: "写作风格（AI只认识出名的大神，如果不出名可以具体描写风格）",
  sectionDescription: "使用方法：",
  sections: [
    {
      id: "plot",
      title: "本章剧情",
      modeLabels: {
        quick: "快捷选项",
        custom: "自定义",
        more: "更多",
      },
      templates: [
        {
          id: "fanqieFrame",
          label: "【🌙】祛AI味，番茄剧情框架，减少描述（十三月）",
          description: "推荐使用细腻版，温度0.8",
          usage: "推荐使用细腻版，温度0.8",
          detailLabel: "查看介绍",
        },
      ],
    },
    {
      id: "requirement",
      title: "写作要求",
      modeLabels: {
        quick: "快捷选项",
        custom: "自定义",
        more: "更多",
      },
      templates: [
        {
          id: "oneClickText",
          label: "【🌙一键成文】情节连贯，适合续写（十三月）",
          description: "必须搭配一整套才是完整的提示词，推荐使用细腻版，温度0.8",
          usage: "必须搭配一整套才是完整的提示词，推荐使用细腻版，温度0.8",
          detailLabel: "查看介绍",
        },
      ],
    },
  ],
  disclaimer: "以上内容均由AI生成,仅供参考和借鉴",
  generateLabel: "生成",
  maxPlotLength: 3000,
} as const;

export const WORK_EDITOR_DOCUMENTS: WorkEditorDocument[] = [
  {
    workId: 1,
    title: "阵纹纪元",
    genre: "小说",
    saveTime: "2026-05-08 01:17:28",
    totalPages: 35,
    activePage: 5,
    chapterLabel: "第 1 章",
    chapterTools: [
      { id: "newChapter", label: "新建章节", icon: "square-plus" },
      { id: "importChapter", label: "导入", icon: "file-plus-2" },
      { id: "sortChapter", label: "排序", icon: "arrow-up-down" },
      { id: "more", label: "更多", icon: "ellipsis" },
    ],
    toolbarActions: [
      { id: "aiWrite", label: "AI写作" },
      { id: "aiPolish", label: "AI扩写润色" },
      { id: "aiProof", label: "AI续写正文" },
      { id: "chapterCheck", label: "章校" },
      { id: "aiOutline", label: "AI拆书" },
      { id: "aiReview", label: "AI审稿" },
      { id: "aiFix", label: "AI纠错" },
      { id: "aiRemove", label: "AI去痕" },
      { id: "moreTools", label: "更多AI工具" },
      { id: "scriptEdit", label: "剧本改编" },
    ],
    chapters: [
      {
        id: 101,
        title: "第 1 章",
        words: 37,
        createdAt: "2025-08-04 22:41:25",
        isBookmarked: true,
        content: ["“师弟，别怪我。”", "“你的纯阳道体，是师姐踏入帝境最好的，也是唯一的祭品。”"],
      },
      {
        id: 102,
        title: "第二章",
        words: 73,
        createdAt: "2025-08-04 22:58:10",
        isBookmarked: true,
         content: ["“第二章师弟，别怪我。”", "“你的纯阳道体，是师姐踏入帝境最好的，也是唯一的祭品。”"],
      },
    ],
    insights: [
      {
        id: "beat",
        title: "本章节奏",
        description: "当前章节适合保留短句和断行，强化压迫感。",
        items: ["开篇对白已经建立角色关系", "第二段适合补一行环境描写", "本章钩子可以在结尾再压一次"],
      },
      {
        id: "memory",
        title: "角色记忆",
        description: "AI 创作时可优先参考的设定摘要。",
        items: ["主角为被逐出宗门的阵法天才", "师姐处于冲击帝境前夜", "纯阳道体是关键冲突点"],
      },
    ],
    meta: [
      { id: "status", label: "状态", value: "连载中" },
      { id: "chapterCount", label: "章节", value: "42 章" },
      { id: "wordCount", label: "总字数", value: "12.8 万字" },
      { id: "updatedAt", label: "最近保存", value: "今天 01:17" },
    ],
  },
  {
    workId: 2,
    title: "都市推演手",
    genre: "小说",
    saveTime: "2026-05-08 00:42:10",
    totalPages: 116,
    activePage: 13,
    chapterLabel: "第 12 章",
    chapterTools: [
      { id: "newChapter", label: "新建章节", icon: "square-plus" },
      { id: "importChapter", label: "导入", icon: "file-plus-2" },
      { id: "sortChapter", label: "排序", icon: "arrow-up-down" },
      { id: "more", label: "更多", icon: "ellipsis" },
    ],
    toolbarActions: [
      { id: "aiWrite", label: "AI写作" },
      { id: "aiPolish", label: "AI扩写润色" },
      { id: "aiProof", label: "AI续写正文" },
      { id: "chapterCheck", label: "章校" },
      { id: "aiOutline", label: "AI拆书" },
      { id: "aiReview", label: "AI审稿" },
      { id: "aiFix", label: "AI纠错" },
      { id: "aiRemove", label: "AI去痕" },
      { id: "moreTools", label: "更多AI工具" },
      { id: "scriptEdit", label: "剧本改编" },
    ],
    chapters: [
      {
        id: 201,
        title: "第 12 章",
        words: 1824,
        createdAt: "2026-05-06 21:13:07",
        content: [
          "陈渡把工牌塞回口袋，抬头看见会议室门口那块电子屏还亮着，像在等他认领今天的命运。",
          "系统给出的推演结果只有两行字，却足够让他在心里复盘三遍接下来每一句该怎么说。",
          "当所有人都觉得他只是来送咖啡的时候，他已经把这场谈判里最危险的一步提前改写了。",
        ],
      },
    ],
    insights: [
      {
        id: "pace",
        title: "爽点推进",
        description: "本章需要继续压住主角底牌，结尾再抛出关键反转。",
        items: ["会议室场景建议增加细节音效", "把系统提示信息拆得更短", "结尾保留下一章商务对手的反击"],
      },
    ],
    meta: [
      { id: "status", label: "状态", value: "已完结" },
      { id: "chapterCount", label: "章节", value: "88 章" },
      { id: "wordCount", label: "总字数", value: "28.4 万字" },
      { id: "updatedAt", label: "最近保存", value: "今天 00:42" },
    ],
  },
  {
    workId: 3,
    title: "旧火重燃",
    genre: "小说",
    saveTime: "2026-05-08 00:11:04",
    totalPages: 0,
    activePage: 0,
    chapterLabel: "",
    chapterTools: [
      { id: "newChapter", label: "新建章节", icon: "square-plus" },
      { id: "importChapter", label: "导入", icon: "file-plus-2" },
      { id: "sortChapter", label: "排序", icon: "arrow-up-down" },
      { id: "more", label: "更多", icon: "ellipsis" },
    ],
    toolbarActions: [
      { id: "aiWrite", label: "AI写作" },
      { id: "aiPolish", label: "AI扩写润色" },
      { id: "aiProof", label: "AI续写正文" },
      { id: "chapterCheck", label: "章校" },
      { id: "aiOutline", label: "AI拆书" },
      { id: "aiReview", label: "AI审稿" },
      { id: "aiFix", label: "AI纠错" },
      { id: "aiRemove", label: "AI去痕" },
      { id: "moreTools", label: "更多AI工具" },
      { id: "scriptEdit", label: "剧本改编" },
    ],
    chapters: [],
    insights: [
      {
        id: "empty",
        title: "开始前建议",
        description: "先建立第一章，再用 AI 工具补完节奏和悬念。",
        items: ["先写开篇案件现场", "补一段主人公视角切入", "整理第一章收尾悬念"],
      },
    ],
    meta: [
      { id: "status", label: "状态", value: "大纲中" },
      { id: "chapterCount", label: "章节", value: "0 章" },
      { id: "wordCount", label: "总字数", value: "1.2 万字" },
      { id: "updatedAt", label: "最近保存", value: "今天 00:11" },
    ],
  },
];

export function getWorkEditorDocument(workId: number) {
  return WORK_EDITOR_DOCUMENTS.find((item) => item.workId === workId) ?? null;
}
