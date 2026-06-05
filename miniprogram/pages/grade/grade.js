const { DATA } = require('../../utils/data');
const app = getApp();

Page({
  data: {
    gradeOptions: DATA.gradeOptions,
    selectedGrade: ''
  },

  onLoad() {
    if (app.globalData.grade) {
      this.setData({ selectedGrade: app.globalData.grade });
    }
  },

  selectGrade(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ selectedGrade: id });
    app.globalData.grade = id;
  },

  goPrev() {
    wx.navigateBack();
  },

  goNext() {
    wx.navigateTo({ url: '/pages/results/results' });
  }
});
