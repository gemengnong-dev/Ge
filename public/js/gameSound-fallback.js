// gameSound-fallback.js  ——  音效引擎加载失败时防止页面崩溃
if (!window.gameSound) { window.gameSound = {
  init:function(){}, inputFocus:function(){}, loginClick:function(){}, loginSuccess:function(){},
  loginFail:function(){}, registerSuccess:function(){}, btnClick:function(){}, error:function(){},
  cardFlip:function(){}, matchSuccess:function(){}, matchFail:function(){}, gameWin:function(){},
  gameOver:function(){}, tabSwitch:function(){}, beastCry:function(){}, hatchCrack:function(){},
  hatchReveal:function(){}, evolve:function(){}, gachaMultiStart:function(){}, gachaCardFlip:function(){},
  gachaReveal:function(){}, skillEquip:function(){}, battleStart:function(){}, battleWin:function(){},
  battleLose:function(){}, battleDraw:function(){}, createVolumeButton:function(){}
}; }