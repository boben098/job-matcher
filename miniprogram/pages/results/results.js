const { DATA } = require('../../utils/data');
const { matchJobs, generateGapAdvice, customTextMatchesJob } = require('../../utils/match');
const app = getApp();

Page({
  data: {
    majorName: '',
    gradeName: '',
    grade: '',
    qualifiedResults: [],
    deepResults: [],
    totalCount: 0,
    aiLoading: false,
    aiAnalysis: ''
  },

  onLoad() {
    const g = app.globalData;
    const majorName = g.customMajor || (DATA.majors.find(m => m.id === g.major)?.name || '');
    const gradeName = DATA.gradeOptions.find(gr => gr.id === g.grade)?.name || '';

    // Run rule-based matching
    const qualified = matchJobs(g.major, g.customMajor, g.interests, g.experiences, g.customInterests, g.customExperiences);

    // Process results: add tag names and gap advice
    const processed = qualified.map(r => {
      const interestTagNames = r.matchDetails.interestMatches.map(id => {
        const t = DATA.interestTags.find(it => it.id === id);
        return t ? t.name : '';
      }).filter(Boolean);

      const expTagNames = r.matchDetails.expMatches.map(id => {
        const t = DATA.experienceTags.find(et => et.id === id);
        return t ? et.name : '';
      }).filter(Boolean);

      const gradeAdvice = r.job.gradeAdvice[g.grade] || '';
      const gapAdvice = generateGapAdvice(r.job, r.matchDetails.gapItems, gradeAdvice).join('\n');

      return {
        ...r,
        matchDetails: {
          ...r.matchDetails,
          interestTagNames,
          expTagNames
        },
        missPercent: 100 - r.matchPercent,
        gapAdvice
      };
    });

    // Deep analysis for non-qualified jobs if needed
    let deepResults = [];
    if (qualified.length < 3) {
      deepResults = this.deepAnalysis(g.major, g.customMajor, g.interests, g.experiences, g.customInterests, g.customExperiences, qualified);
    }

    this.setData({
      majorName,
      gradeName,
      grade: g.grade,
      qualifiedResults: processed,
      deepResults,
      totalCount: processed.length + deepResults.length
    });

    // Call AI for deep analysis
    this.callAIAnalysis(g);
  },

  deepAnalysis(major, customMajor, interests, experiences, customInterests, customExperiences, existingResults) {
    const existingJobIds = new Set(existingResults.map(r => r.job.id));
    const allUserText = [...customInterests, ...customExperiences].join(' ').toLowerCase();
    const allTags = [
      ...interests.map(id => { const t = DATA.interestTags.find(it => it.id === id); return t ? t.name : ''; }),
      ...experiences.map(id => { const t = DATA.experienceTags.find(et => et.id === id); return t ? et.name : ''; })
    ].join(' ').toLowerCase();
    const combinedText = allUserText + ' ' + allTags;

    if (combinedText.trim().length < 4) return [];

    const potentialResults = [];
    DATA.jobs.forEach(job => {
      if (existingJobIds.has(job.id)) return;
      const jobPool = [job.name, ...job.keySkills, job.description,
        ...(job.boostTags || []).map(id => {
          const t = DATA.interestTags.find(it => it.id === id) || DATA.experienceTags.find(et => et.id === id);
          return t ? t.name : '';
        })
      ].join(' ').toLowerCase();

      let matchCount = 0;
      const matchedKeywords = [];
      const checkedSubstrings = new Set();
      for (let i = 0; i <= combinedText.length - 2; i++) {
        const sub = combinedText.substring(i, i + 2);
        if (checkedSubstrings.has(sub)) continue;
        checkedSubstrings.add(sub);
        if (jobPool.includes(sub) && sub.trim().length === 2) {
          matchCount++;
          matchedKeywords.push(sub);
        }
      }
      job.keySkills.forEach(skill => {
        if (combinedText.includes(skill.toLowerCase())) {
          matchCount += 2;
          if (!matchedKeywords.includes(skill)) matchedKeywords.push(skill);
        }
      });
      if (combinedText.includes(job.name.toLowerCase())) {
        matchCount += 3;
        if (!matchedKeywords.includes(job.name)) matchedKeywords.push(job.name);
      }

      if (matchCount >= 2) {
        const gradeAdvice = job.gradeAdvice[app.globalData.grade] || '';
        const gapAdvice = generateGapAdvice(job, job.keySkills, gradeAdvice).join('\n');
        potentialResults.push({
          job,
          matchScore: matchCount,
          matchedKeywords: [...new Set(matchedKeywords)],
          isDeepAnalysis: true,
          gapAdvice
        });
      }
    });

    potentialResults.sort((a, b) => b.matchScore - a.matchScore);
    return potentialResults.slice(0, 3);
  },

  callAIAnalysis(g) {
    this.setData({ aiLoading: true });

    wx.cloud.callFunction({
      name: 'analyzeJobs',
      data: {
        major: g.customMajor || (DATA.majors.find(m => m.id === g.major)?.name || ''),
        interests: g.interests.map(id => {
          const t = DATA.interestTags.find(it => it.id === id);
          return t ? t.name : '';
        }).filter(Boolean),
        customInterests: g.customInterests,
        experiences: g.experiences.map(id => {
          const t = DATA.experienceTags.find(et => et.id === id);
          return t ? t.name : '';
        }).filter(Boolean),
        customExperiences: g.customExperiences,
        grade: DATA.gradeOptions.find(gr => gr.id === g.grade)?.name || '',
        topJobs: this.data.qualifiedResults.slice(0, 3).map(r => r.job.name)
      },
      success: res => {
        this.setData({
          aiLoading: false,
          aiAnalysis: res.result?.analysis || '分析完成，请参考上方匹配结果'
        });
      },
      fail: err => {
        console.error('AI分析失败:', err);
        this.setData({
          aiLoading: false,
          aiAnalysis: 'AI分析暂时不可用，请参考上方的规则匹配结果'
        });
      }
    });
  },

  restart() {
    app.globalData = {
      major: '',
      customMajor: '',
      interests: [],
      customInterests: [],
      experiences: [],
      customExperiences: [],
      expCategoryHasContent: {},
      grade: ''
    };
    wx.reLaunch({ url: '/pages/major/major' });
  }
});
