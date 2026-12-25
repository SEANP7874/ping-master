[
("clamp((bp.x-80)*.07,-4,4)","clamp((bp.x-80)*.13,-8,8)"),
# 오프닝은 재생을 시작한 순간 본 것으로 기록 (도중에 화면이 새로 열려도 다시 나오지 않음)
("  try{Music.stop&&Music.stop();}catch(e){}\n  const end=","  try{Music.stop&&Music.stop();}catch(e){}try{sessionStorage.setItem('pm.op','1');localStorage.setItem('pm.opAt',String(Date.now()));}catch(e){}\n  const end="),
("try{seen=sessionStorage.getItem('pm.op')==='1';}catch(e){}","try{seen=sessionStorage.getItem('pm.op')==='1'||Date.now()-(+localStorage.getItem('pm.opAt')||0)<120000;}catch(e){}"),
]
