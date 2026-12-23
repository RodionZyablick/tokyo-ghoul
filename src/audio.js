// Original ambient score. No audio is started before the sound button is pressed.
export class Score {
  enabled = false
  scene = 0
  start() {
    const ctx = (this.ctx = new AudioContext())
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)
    this.echo = ctx.createDelay(3)
    const tail = ctx.createGain()
    this.echo.delayTime.value = 0.66
    tail.gain.value = 0.38
    this.echo.connect(tail).connect(this.echo)
    tail.connect(this.master)
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const air = ctx.createBufferSource()
    air.buffer = this.noise
    air.loop = true
    this.wind = ctx.createBiquadFilter()
    this.wind.type = 'lowpass'
    this.wind.frequency.value = 430
    const level = ctx.createGain()
    level.gain.value = 0.082
    air.connect(this.wind).connect(level).connect(this.master)
    air.start()
    this.drones = [1, 1.009, 1.5, 2.005, 3.004].map((hz, i) => {
      const osc = ctx.createOscillator()
      osc.type = i === 0 ? 'triangle' : 'sine'
      const tremolo = ctx.createOscillator(),
        amount = ctx.createGain(),
        volume = ctx.createGain()
      tremolo.frequency.value = 0.065 + 0.032 * i
      volume.gain.value = 0.112 / (i + 1)
      amount.gain.value = 0.05 / (i + 1)
      tremolo.connect(amount).connect(volume.gain)
      tremolo.start()
      osc.connect(volume).connect(this.master)
      osc.start()
      return { osc, hz }
    })
    let tick = 0
    setInterval(() => {
      if (!this.enabled || document.hidden) return
      const ratio = [4, 6, 8, 9, 6, 4, 3, 6, 8, 12, 11.25, 8][tick++ % 12]
      const t = ctx.currentTime
      this.tone(t, ratio * this.root, 0.032, 3.8)
      if (tick % 3 === 0) this.tone(t + 0.46, this.root * 12, 0.016, 2.3)
      if (['surgery', 'hunger', 'count', 'centipede'].includes(this.scene)) {
        this.tone(t, this.root * 1.2, 0.21, 0.35)
        this.tone(t + 0.25, this.root * 1.12, 0.12, 0.32)
      }
    }, 1750)
  }
  tone(t, f, v, d) {
    const o = this.ctx.createOscillator(),
      g = this.ctx.createGain()
    o.frequency.value = f
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + d * 0.07)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(this.master)
    g.connect(this.echo)
    o.start(t)
    o.stop(t + d + 0.1)
  }
  cue(id) {
    this.scene = id
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.root = {
      prologue: 55,
      district: 65.4,
      fracture: 41.2,
      rush: 55,
      surgery: 46.25,
      aogiri: 36.71,
      departure: 49,
      siege: 51.91,
      encounter: 48.999,
      hunger: 36.71,
      touka: 61.735,
      mask: 46.25,
      count: 43.65,
      visitor: 43.65,
      lab: 30.87,
      bridge: 49,
      hide: 58.27,
      clash: 41.2,
      route: 32.7,
      silence: 55,
      ghoul: 51.91,
      centipede: 41.2,
      reaper: 36.71,
      flowers: 65.4,
    }[id]
    this.drones.forEach(({ osc, hz }) => osc.frequency.setTargetAtTime(hz * this.root, t, 0.18))
    this.wind.frequency.setTargetAtTime(id === 'encounter' || id === 'bridge' ? 3700 : 480, t, 0.6)
  }
  cut(scene) {
    if (!this.enabled) return
    const c = this.ctx,
      t = c.currentTime,
      n = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain()
    n.buffer = this.noise
    f.type = 'bandpass'
    f.Q.value = 0.8
    f.frequency.setValueAtTime(140, t)
    const blade = scene === 'reaper' || scene === 'mask' || scene === 'clash'
    f.frequency.exponentialRampToValueAtTime(
      blade ? 5700 : scene === 'flowers' ? 840 : 1700,
      t + (blade ? 0.18 : 0.27),
    )
    f.frequency.exponentialRampToValueAtTime(76, t + 0.76)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.24, t + 0.29)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.78)
    n.connect(f).connect(g).connect(this.master)
    n.start(t)
    n.stop(t + 1)
    this.tone(t + 0.28, blade ? 39 : 48, 0.19, 1.05)
    if (['flowers', 'hide', 'silence', 'visitor', 'touka', 'district', 'siege'].includes(scene))
      [2, 4, 6, 9].forEach((harmonic, i) =>
        this.tone(t + 0.4 + i * 0.088, 65.4 * harmonic, 0.065 / (1 + i * 0.5), 3.6),
      )
    if (blade) [860, 1290, 1976].forEach((freq, i) => this.tone(t + 0.216 + i * 0.022, freq, 0.014, 1.4))
  }
  async toggle() {
    if (!this.ctx) this.start()
    await this.ctx.resume()
    this.enabled = !this.enabled
    this.cue(this.scene)
    if (this.enabled) this.tone(this.ctx.currentTime, this.root * 4, 0.055, 2)
    this.master.gain.setTargetAtTime(this.enabled ? 0.66 : 0, this.ctx.currentTime, 0.12)
    return this.enabled
  }
}
