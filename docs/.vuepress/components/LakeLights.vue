<script setup>
defineProps({ still: Boolean })
</script>

<template>
  <div class="lights" :class="{ still }" aria-hidden="true">
    <i v-for="i in 13" :key="i" class="glint" :style="{ left: 41 + i * 2.3 + '%', top: 72 + (i * 7 % 13) + '%', animationDelay: -i * .73 + 's' }" />
    <i v-for="i in 9" :key="'light' + i" class="mote" :style="{ left: 48 + i * 5 + '%', top: 88 - (i * 13 % 34) + '%', animationDelay: -i * 1.3 + 's' }" />
    <i class="meteor" />
  </div>
</template>

<style scoped lang="scss">
.lights { position: absolute; inset: 0; pointer-events: none; }
.lights i { position: absolute; opacity: 0; }
.glint {
  width: 8px;
  height: 2px;
  background: #fff;
  box-shadow: 0 0 5px white;
  animation: shimmer 3.2s ease-in-out infinite;
}
.mote {
  width: 6px;
  height: 4px;
  background: #ecff98;
  animation: drift 9s linear infinite;
}
[data-theme='dark'] .lights {
  .mote {
    background: #fff9ac;
    width: 4px;
    box-shadow: 0 0 6px 2px #ffc654;
    animation-name: firefly;
  }
  .glint { background: #ffe6b2; box-shadow: 0 0 4px #ffcf82; }
  .meteor {
    width: 6%;
    height: 2px;
    top: 9%;
    left: 62%;
    background: linear-gradient(90deg, #fff, transparent);
    animation: shoot 11s linear infinite 1.2s;
  }
}

.lights.still i { animation-play-state: paused; }

@keyframes shimmer {
  0%, 55%, 100% { opacity: 0; transform: scaleX(.25); }
  76% { opacity: .95; transform: scaleX(1.5); }
}
@keyframes drift {
  0% { transform: translate(0, -100px); }
  40% { opacity: .8; }
  100% { transform: translate(-110px, 55px) rotate(200deg); }
}
@keyframes firefly {
  0%, 100% { transform: translate(-10px, 20px); }
  35%, 65% { opacity: .95; }
  50% { opacity: .35; transform: translate(18px, -12px); }
}
@keyframes shoot {
  0% { transform: rotate(-29deg); }
  2% { opacity: 1; }
  8%, 100% { opacity: 0; transform: rotate(-29deg) translateX(-220%); }
}
@media (prefers-reduced-motion: reduce) { .lights { display: none; } }
</style>
