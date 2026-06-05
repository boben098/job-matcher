const { EXP_CATEGORIES } = require('../../utils/data');
const app = getApp();

Page({
  data: {
    categories: [],
    canNext: false
  },

  onLoad() {
    // Build categories with UI state
    const categories = EXP_CATEGORIES.map(cat => ({
      ...cat,
      selectedPresets: [],
      customTexts: [],
      textInput: ''
    }));
    this.setData({ categories });

    // Restore state
    const g = app.globalData;
    if (g.experiences.length > 0 || g.customExperiences.length > 0) {
      const restored = categories.map(cat => {
        const catPresets = g.experiences.filter(eid =>
          cat.presetTags.some(pt => pt.id === eid)
        );
        const catCustoms = g.customExperiences.filter(() => true); // all go to each cat
        return {
          ...cat,
          selectedPresets: catPresets,
          customTexts: catCustoms
        };
      });
      this.setData({ categories: restored });
      this.checkCanNext();
    }
  },

  togglePreset(e) {
    const catId = e.currentTarget.dataset.cat;
    const tagId = e.currentTarget.dataset.tag;
    const categories = this.data.categories.map(cat => {
      if (cat.id !== catId) return cat;
      const selected = [...cat.selectedPresets];
      const idx = selected.indexOf(tagId);
      if (idx >= 0) selected.splice(idx, 1);
      else selected.push(tagId);
      return { ...cat, selectedPresets: selected };
    });
    this.setData({ categories });
    this.syncToGlobal();
    this.checkCanNext();
  },

  onTextInput(e) {
    const catId = e.currentTarget.dataset.cat;
    const val = e.detail.value;
    const categories = this.data.categories.map(cat => {
      if (cat.id !== catId) return cat;
      return { ...cat, textInput: val };
    });
    this.setData({ categories });
  },

  addCustomText(e) {
    const catId = e.currentTarget.dataset.cat;
    const categories = this.data.categories.map(cat => {
      if (cat.id !== catId) return cat;
      const val = cat.textInput.trim();
      if (!val) return cat;
      return {
        ...cat,
        customTexts: [...cat.customTexts, val],
        textInput: ''
      };
    });
    this.setData({ categories });
    this.syncToGlobal();
    this.checkCanNext();
  },

  removeCustomText(e) {
    const catId = e.currentTarget.dataset.cat;
    const idx = e.currentTarget.dataset.index;
    const categories = this.data.categories.map(cat => {
      if (cat.id !== catId) return cat;
      const customTexts = [...cat.customTexts];
      customTexts.splice(idx, 1);
      return { ...cat, customTexts };
    });
    this.setData({ categories });
    this.syncToGlobal();
    this.checkCanNext();
  },

  syncToGlobal() {
    let allPresets = [];
    let allCustoms = [];
    this.data.categories.forEach(cat => {
      allPresets.push(...cat.selectedPresets);
      allCustoms.push(...cat.customTexts);
    });
    // Deduplicate
    app.globalData.experiences = [...new Set(allPresets)];
    app.globalData.customExperiences = [...new Set(allCustoms)];
  },

  checkCanNext() {
    // Must have at least one custom text in any category
    const hasCustom = this.data.categories.some(cat => cat.customTexts.length > 0);
    this.setData({ canNext: hasCustom });
  },

  goPrev() {
    wx.navigateBack();
  },

  goNext() {
    wx.navigateTo({ url: '/pages/grade/grade' });
  }
});
