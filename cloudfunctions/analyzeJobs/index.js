const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

// DeepSeek API配置 - 在云函数环境变量中设置
// 设置方式: 云开发控制台 > 云函数 > analyzeJobs > 配置 > 环境变量
// DEEPSEEK_API_KEY = your_api_key
const API_KEY = process.env.DEEPSEEK_API_KEY || '';
const API_URL = 'https://api.deepseek.com/chat/completions';

exports.main = async (event, context) => {
  const { major, interests, customInterests, experiences, customExperiences, grade, topJobs } = event;

  if (!API_KEY) {
    return {
      analysis: generateFallbackAnalysis(major, interests, customInterests, experiences, customExperiences, grade, topJobs)
    };
  }

  const userSummary = `
专业：${major}
年级：${grade}
兴趣方向：${[...interests, ...customInterests].join('、') || '未选择'}
实践经历：${[...experiences, ...customExperiences].join('；') || '未填写'}
当前匹配岗位：${topJobs.join('、')}
`.trim();

  const prompt = `你是一位资深职业规划师，专门为文科/商科/设计类应届生提供求职方向建议。

用户信息：
${userSummary}

请基于以上信息，用简洁易懂的语言完成以下分析（不要为具体公司打广告，只做方向性推荐）：

1. **岗位匹配解读**：为什么这几个岗位适合Ta？结合Ta的背景简要说明。
2. **潜力方向**：除了已匹配的岗位，基于Ta的技能组合，还有哪些值得尝试的方向？列出2-3个。
3. **关键行动建议**：Ta现在最应该做的3件事是什么？要具体可执行。
4. **简历突破口**：结合Ta的经历，简历上应该重点突出什么？

请用分段格式输出，每段不超过3句话。整体字数控制在300字以内。`;

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: '你是职业规划师，为应届生提供岗位方向建议。只做方向推荐，不为具体公司打广告。回复简洁，不超过300字。' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 600,
        temperature: 0.7
      })
    });

    const data = await res.json();
    if (data.choices && data.choices[0]) {
      return { analysis: data.choices[0].message.content };
    }
    return { analysis: generateFallbackAnalysis(major, interests, customInterests, experiences, customExperiences, grade, topJobs) };
  } catch (err) {
    console.error('DeepSeek API error:', err);
    return { analysis: generateFallbackAnalysis(major, interests, customInterests, experiences, customExperiences, grade, topJobs) };
  }
};

// Fallback: when API is not available
function generateFallbackAnalysis(major, interests, customInterests, experiences, customExperiences, grade, topJobs) {
  const allInterests = [...interests, ...customInterests];
  const allExps = [...experiences, ...customExperiences];

  let analysis = `【匹配解读】\n作为${major}同学，你在${allInterests.slice(0, 3).join('、')}方面有明确兴趣，配合${allExps.slice(0, 2).join('、')}的经历，与${topJobs.slice(0, 2).join('、')}方向较为匹配。\n\n`;

  analysis += `【行动建议】\n1. 针对目标岗位优化简历，突出相关经历和成果\n2. 尽快找到1-2段对口的实习或项目经历\n3. 多关注目标岗位的招聘要求，针对性补强技能\n\n`;

  analysis += `【简历突破口】\n重点突出你的${allExps.length > 0 ? '实践成果' : '兴趣和学习能力'}，用数据说话，展现你的成长潜力。`;

  return analysis;
}
