const { DATA } = require('../../utils/data');
const app = getApp();

Page({
  data: {
    majorNames: [],
    selectedMajor: '',
    selectedMajorName: '',
    customMajorInput: '',
    customMajor: '',
    canNext: false
  },

  onLoad() {
    const majorNames = DATA.majors.map(m => m.name);
    this.setData({ majorNames });
    // Restore state
    if (app.globalData.major) {
      const m = DATA.majors.find(m => m.id === app.globalData.major);
      this.setData({
        selectedMajor: app.globalData.major,
        selectedMajorName: m ? m.name : '',
        canNext: true
      });
    }
    if (app.globalData.customMajor) {
      this.setData({
        customMajor: app.globalData.customMajor,
        canNext: true
      });
    }
  },

  onMajorPick(e) {
    const idx = e.detail.value;
    const major = DATA.majors[idx];
    this.setData({
      selectedMajor: major.id,
      selectedMajorName: major.name,
      customMajor: '',
      canNext: true
    });
    app.globalData.major = major.id;
    app.globalData.customMajor = '';
  },

  onCustomMajorInput(e) {
    this.setData({ customMajorInput: e.detail.value });
  },

  addCustomMajor() {
    const val = this.data.customMajorInput.trim();
    if (!val) return;
    this.setData({
      customMajor: val,
      selectedMajor: '',
      selectedMajorName: '',
      customMajorInput: '',
      canNext: true
    });
    app.globalData.customMajor = val;
    app.globalData.major = '';
  },

  removeCustomMajor() {
    this.setData({ customMajor: '', canNext: false });
    app.globalData.customMajor = '';
  },

  goNext() {
    wx.navigateTo({ url: '/pages/interests/interests' });
  }
});
