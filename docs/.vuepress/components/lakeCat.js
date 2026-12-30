export const catKey = 'SUHE_LAKE_CAT'

// 只保留养成进度和喜好，不保存鼠标位置或互动时间。
export function catState(value) {
  const hearts = Number.isInteger(value?.hearts) ? Math.min(6, Math.max(0, value.hearts)) : 0
  const sleeping = value?.sleeping === true
  return {
    hearts, sleeping,
    follow: !sleeping && hearts >= 3 && value?.follow === true,
    scarf: hearts >= 6 && value?.scarf === true,
  }
}

export function interactCat(state, action) {
  const cat = { ...state }
  if (action === 'sleep') {
    cat.sleeping = !cat.sleeping
    cat.follow = false
  } else if (action === 'scarf') {
    cat.scarf = !cat.scarf
  } else if (!cat.sleeping) {
    if (action === 'follow') cat.follow = !cat.follow
    if (action === 'feed' || action === 'pet') {
      if (cat.hearts === 5) cat.scarf = true
      cat.hearts++
    }
  }
  return catState(cat)
}
