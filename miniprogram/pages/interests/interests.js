const { DATA } = require('../../utils/data');
const app = getApp();

Page({
  data: {
    interestTags: [],
    selectedInterests: [],
    customInput: '',
    customInterests: [],
    canNext: false
  },

  onLoad() {
    this.setData({ interestTags: DATA.interestTags });
    // Restore state
    if (app.globalData.interests.length > 0) {
      this.setData({ selectedInterests: [...app.globalData.interests] });
    }
    if (app.globalData.customInterests.length > 0) {
      this.setData({ customInterests: [...app.globalData.customInterests] });
    }
    this.checkCanNext();
  },

  toggleInterest(e) {
    const id = e.currentTarget.dataset.id;
    let selected = [...this.data.selectedInterests];
    const idx = selected.indexOf(id);
    if (idx >= 0) {
      selected.splice(idx, 1);
    } else {
      selected.push(id);
    }
    this.setData({ selectedInterests: selected });
    app.globalData.interests = selected;
    this.checkCanNext();
  },

  onCustomInput(e) {
    this.setData({ customInput: e.detail.value });
  },

  addCustomInterest() {
    const val = this.data.customInput.trim();
    if (!val) return;
    const customInterests = [...this.data.customInterests, val];
    this.setData({ customInterests, customInput: '' });
    app.globalData.customInterests = customInterests;
    this.checkCanNext();
  },

  removeCustomInterest(e) {
    const idx = e.currentTarget.dataset.index;
    const customInterests = [...this.data.customInterests];
    customInterests.splice(idx, 1);
    this.setData({ customInterests });
    app.globalData.customInterests = customInterests;
    this.checkCanNext();
  },

  checkCanNext() {
    const canNext = this.data.selectedInterests.length > 0 || this.data.customInterests.length > 0;
    this.setData({ canNext });
  },

  goPrev() {
    wx.navigateBack();
  },

  goNext() {
    wx.navigateTo({ url: '/pages/experience/experience' });
  }
});
