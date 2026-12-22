<template>
  <main>
    <h1>Atlas needs a stronger device</h1>
    <p>
      This film is drawn live by your graphics card, and this browser or device can’t do that. Please open it in an
      up-to-date Chrome, Edge or Safari on a newer computer or phone.
    </p>
  </main>
</template>

<style scoped>
main {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1.4rem;
  min-height: 100dvh;
  padding: 2rem var(--edge);
  text-align: center;
}
h1 {
  font-size: clamp(2.5rem, 6.5vw, 6rem);
  text-wrap: balance;
}
p {
  max-width: 38ch;
  font-size: clamp(1.0625rem, 1.5vw, 1.5rem);
  line-height: 1.5;
  text-wrap: pretty;
}
</style>
