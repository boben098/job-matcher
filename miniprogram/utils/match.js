const { DATA } = require('./data');

const UNIVERSAL_BOOST_EXPERIENCES = [
  'student_union', 'competition', 'competition_startup', 'volunteer',
  'debating', 'writing_competition', 'design_competition', 'portfolio_work'
];

function matchJobs(major, customMajor, interests, experiences, customInterests, customExperiences) {
  const results = [];
  const isCustomMajor = !!customMajor;

  DATA.jobs.forEach(job => {
    let score = 0;
    let maxPossibleScore = 40; // base eligibility
    let isEligible = false;
    let isCrossMajor = false;
    let isCrossMajorCustom = false;

    // 1. Major eligibility (40pts base)
    if (isCustomMajor) {
      isEligible = true;
      isCrossMajorCustom = true;
    } else if (job.eligibleMajors.includes(major)) {
      isEligible = true;
      score += 40;
    }

    // Check experienceBoost for cross-major
    if (!isEligible && job.experienceBoost) {
      const hasBoost = experiences.some(eid => job.experienceBoost.includes(eid));
      if (hasBoost) {
        isEligible = true;
        isCrossMajor = true;
        score += 20;
        maxPossibleScore = 85;
      }
    }

    // Check custom text for cross-major
    if (!isEligible) {
      const allCustom = [...customInterests, ...customExperiences];
      const hasCustomMatch = allCustom.some(text => customTextMatchesJob(text, job));
      if (hasCustomMatch) {
        isEligible = true;
        isCrossMajorCustom = true;
        score += 15;
        maxPossibleScore = 75;
      }
    }

    if (!isEligible) return;

    // 2. Interest tags match (15pts each)
    const interestMatches = interests.filter(id => job.boostTags.includes(id));
    score += interestMatches.length * 15;
    maxPossibleScore += job.boostTags.filter(id => {
      return DATA.interestTags.some(t => t.id === id);
    }).length * 15;

    // 3. Experience tags match (10pts each)
    const expMatches = experiences.filter(id => job.boostTags.includes(id));
    score += expMatches.length * 10;
    maxPossibleScore += job.boostTags.filter(id => {
      return DATA.experienceTags.some(t => t.id === id);
    }).length * 10;

    // 4. Experience boost (20pts each)
    if (job.experienceBoost) {
      const boostMatches = experiences.filter(id => job.experienceBoost.includes(id));
      score += boostMatches.length * 20;
      maxPossibleScore += job.experienceBoost.length * 20;
    }

    // 5. Universal boost experiences (8pts each)
    const universalMatches = experiences.filter(id => UNIVERSAL_BOOST_EXPERIENCES.includes(id));
    score += universalMatches.length * 8;

    // 6. Custom interest text match (10pts each)
    const customIntMatches = [];
    customInterests.forEach(text => {
      if (customTextMatchesJob(text, job)) {
        score += 10;
        customIntMatches.push(text);
      }
    });

    // 7. Custom experience text match (12pts each)
    const customExpMatches = [];
    customExperiences.forEach(text => {
      if (customTextMatchesJob(text, job)) {
        score += 12;
        customExpMatches.push(text);
      }
    });

    // Gap analysis
    const gapSkills = job.keySkills.filter(skill => {
      const allUserTags = [
        ...interests.map(id => { const t = DATA.interestTags.find(it => it.id === id); return t ? t.name : ''; }),
        ...experiences.map(id => { const t = DATA.experienceTags.find(et => et.id === id); return t ? et.name : ''; }),
        ...customInterests, ...customExperiences
      ];
      return !allUserTags.some(tag => tag.includes(skill) || skill.includes(tag));
    });

    const matchPercent = Math.min(Math.round((score / maxPossibleScore) * 100), 99);

    results.push({
      job,
      score,
      maxPossibleScore,
      matchPercent,
      isCrossMajor: isCrossMajor || isCrossMajorCustom,
      isCustomMajor,
      matchDetails: {
        interestMatches,
        expMatches,
        customInterests: customIntMatches,
        customExperiences: customExpMatches,
        gapItems: gapSkills
      }
    });
  });

  results.sort((a, b) => b.score - a.score);

  // Filter below 50%
  const qualified = results.filter(r => r.matchPercent >= 50);

  return qualified.slice(0, 5);
}

function customTextMatchesJob(text, job) {
  const lowerText = text.toLowerCase();
  const jobPool = [
    job.name, ...job.keySkills, job.description,
    ...(job.boostTags || []).map(id => {
      const t = DATA.interestTags.find(it => it.id === id) || DATA.experienceTags.find(et => et.id === id);
      return t ? t.name : '';
    })
  ].join(' ').toLowerCase();

  for (let i = 0; i <= lowerText.length - 2; i++) {
    const sub = lowerText.substring(i, i + 2);
    if (sub.trim().length === 2 && jobPool.includes(sub)) {
      return true;
    }
  }
  return false;
}

function generateGapAdvice(job, gapItems, gradeAdvice) {
  const advices = [];
  gapItems.forEach(skill => {
    if (skill.includes('写作') || skill.includes('文案')) {
      advices.push('多练习不同场景的写作，从模仿优秀案例开始积累作品集');
    } else if (skill.includes('数据') || skill.includes('分析')) {
      advices.push('学习Excel高级函数和基础SQL，用真实数据集练习分析报告');
    } else if (skill.includes('策划') || skill.includes('规划')) {
      advices.push('拆解3-5个经典策划案例，从模仿到独立输出完整策划方案');
    } else if (skill.includes('沟通') || skill.includes('协调')) {
      advices.push('主动争取跨部门协作机会，练习向上汇报和横向推进');
    } else if (skill.includes('运营') || skill.includes('增长')) {
      advices.push('从运营个人账号开始，熟悉内容-流量-转化的完整链路');
    } else if (skill.includes('执行') || skill.includes('落地')) {
      advices.push('用项目管理思维拆解目标，练习从计划到交付的闭环');
    } else if (skill.includes('设计') || skill.includes('界面') || skill.includes('视觉') || skill.includes('排版')) {
      advices.push('系统学习设计软件(Figma/PS/AI)，多临摹优秀设计作品，积累作品集');
    } else if (skill.includes('动效') || skill.includes('交互')) {
      advices.push('学习AE/Figma原型动效，理解交互反馈逻辑，积累交互动效作品');
    } else if (skill.includes('空间') || skill.includes('景观') || skill.includes('规划')) {
      advices.push('学习CAD/SU/3DMax等空间建模软件，多观察分析优秀空间案例');
    } else if (skill.includes('建模') || skill.includes('3D') || skill.includes('产品造型')) {
      advices.push('学习Rhino/Keyshot等3D工具，练习产品手绘和建模渲染');
    } else if (skill.includes('审计') || skill.includes('税') || skill.includes('合规')) {
      advices.push('补充相关法规和实务知识，通过实习或考证来积累实操经验');
    } else if (skill.includes('会计') || skill.includes('核算') || skill.includes('财务')) {
      advices.push('夯实会计基础，学习财务软件操作，考取初级会计职称');
    } else if (skill.includes('品牌') || skill.includes('风格')) {
      advices.push('多拆解品牌案例，练习品牌视觉推导和风格体系搭建');
    } else if (skill.includes('用户研究') || skill.includes('原型')) {
      advices.push('学习用户调研方法和原型工具，积累从研究到设计落地的完整案例');
    } else if (skill.includes('剪辑') || skill.includes('制作')) {
      advices.push('用手机+剪映从模仿开始，积累短视频制作经验');
    } else {
      advices.push('通过实习、项目或自学补充相关技能，积累可展示的成果');
    }
  });
  return advices;
}

module.exports = { matchJobs, customTextMatchesJob, generateGapAdvice };
