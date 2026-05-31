import { AI_WORK_CONTEXT_CATEGORY_IDS, AI_WORK_PROMPT_CATEGORY_IDS } from "@/lib/config/constants";
import type { AiGeneratePanelConfig, WorkEditorDocument } from "@/types/workEditor";

export const AI_GENERATE_PANEL_CONFIG: AiGeneratePanelConfig = {
  title: "AI写作(一般用于章节正文写作)",
  tutorialLabel: "新手教程",
  advancedLabel: "高级功能",
  advancedDescription:
    "通过提供角色、词条、关联知识等元数据，能够有效提高 AI 创作内容的质量和相关性",
  modelLabel: "AI模型",
  plotLabel: "本章剧情",
  plotShortcutHint: "按 Alt+K/Command+K 或",
  quickInputLabel: "点这里",
  plotShortcutSuffix: "打开快捷输入",
  plotPlaceholder: "在这里输入你的剧情片段或者细纲",
  plotRequired: true,
  plotRequiredMessage: "请输入本章剧情",
  plotContextCategoryId: AI_WORK_CONTEXT_CATEGORY_IDS.currentChapter,
  sections: [
    {
      id: "style",
      categoryId: AI_WORK_PROMPT_CATEGORY_IDS.writeStyle,
      title: "写作风格",
      customPromptPlaceholder: "请输入写作风格",
      customPromptSource: "user_prompt",
      modeLabels: {
        quick: "快捷选项",
        custom: "自定义",
        more: "更多",
      },
    },
    {
      id: "requirement",
      categoryId: AI_WORK_PROMPT_CATEGORY_IDS.writeRequirement,
      title: "写作要求",
      customPromptPlaceholder: "请输入写作要求",
      customPromptSource: "user_prompt",
      modeLabels: {
        quick: "快捷选项",
        custom: "自定义",
        more: "更多",
      },
    },
  ],
  disclaimer: "以上内容均由AI生成,仅供参考和借鉴",
  generateLabel: "生成",
  maxPlotLength: 3000,
  customPromptMaxRows: 25,
} as const;

export const AI_CONTINUE_PANEL_CONFIG: AiGeneratePanelConfig = {
  ...AI_GENERATE_PANEL_CONFIG,
  title: "AI续写正文",
  plotLabel: "后续剧情",
  plotPlaceholder: "在这里输入后续剧情片段或者细纲",
  plotRequired: false,
  plotRequiredMessage: "请输入后续剧情",
  plotContextCategoryId: AI_WORK_CONTEXT_CATEGORY_IDS.followUpPlot,
  sections: [
    {
      id: "requirement",
      categoryId: AI_WORK_PROMPT_CATEGORY_IDS.continueRequirement,
      title: "续写要求",
      customPromptPlaceholder: "请输入续写要求",
      customPromptSource: "user_prompt",
      modeLabels: {
        quick: "快捷选项",
        custom: "自定义",
        more: "更多",
      },
    },
  ],
} as const;

export const AI_CHAPTER_OUTLINE_PANEL_CONFIG: AiGeneratePanelConfig = {
  ...AI_CONTINUE_PANEL_CONFIG,
  title: "续写章纲",
  sections: [
    {
      id: "requirement",
      categoryId: AI_WORK_PROMPT_CATEGORY_IDS.chapterOutlineRequirement,
      title: "续写要求",
      customPromptPlaceholder: "请输入续写要求",
      customPromptSource: "user_prompt",
      modeLabels: {
        quick: "快捷选项",
        custom: "自定义",
        more: "更多",
      },
    },
  ],
} as const;

export const AI_POLISH_PANEL_CONFIG: AiGeneratePanelConfig = {
  title: "AI扩写润色",
  tutorialLabel: "",
  advancedLabel: "高级功能",
  advancedDescription:
    "通过提供角色、词条、关联知识等元数据，能够有效提高 AI 创作内容的质量和相关性",
  modelLabel: "AI模型",
  plotLabel: "扩写文本",
  plotHint: "超过上限2500的字数不会发送给AI",
  plotShortcutHint: "",
  quickInputLabel: "",
  plotShortcutSuffix: "",
  plotPlaceholder: "请输入扩写内容",
  plotRequired: true,
  plotRequiredMessage: "请输入扩写内容",
  plotContextCategoryId: AI_WORK_CONTEXT_CATEGORY_IDS.expansionText,
  sections: [
    {
      id: "requirement",
      categoryId: AI_WORK_PROMPT_CATEGORY_IDS.polishRequirement,
      required: true,
      title: "扩写要求",
      customPromptPlaceholder: "请输入扩写要求",
      customPromptSource: "user_prompt",
      modeLabels: {
        quick: "快捷选项",
        custom: "自定义",
        more: "更多",
      },
    },
  ],
  disclaimer: "以上内容均由AI生成,仅供参考和借鉴",
  generateLabel: "生成",
  maxPlotLength: 2500,
  customPromptMaxRows: 25,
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
      { id: "chapterCheck", label: "章纲" },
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
        order: 1,
        createdAt: "2025-08-04 22:41:25",
        isBookmarked: true,
        summary: "师姐以纯阳道体作为踏入帝境的祭品，开篇建立主角与师姐之间的核心冲突。",
        content: ["“师弟，别怪我。”", "“你的纯阳道体，是师姐踏入帝境最好的，也是唯一的祭品。”"],
      },
      {
        id: 102,
        title: "第二章",
        words: 73,
        order: 2,
        createdAt: "2025-08-04 22:58:10",
        isBookmarked: true,
        summary: "第二章延续第一章的祭品危机，以更直接的对白加深主角被逼入绝境的压迫感。",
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
      { id: "chapterCheck", label: "章纲" },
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
        order: 12,
        createdAt: "2026-05-06 21:13:07",
        summary: "陈渡在会议室前提前完成推演，把看似普通的送咖啡场景转化为掌控谈判节奏的关键一步。",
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
      { id: "chapterCheck", label: "章纲" },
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
