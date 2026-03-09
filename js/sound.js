// Procedural sound effects using Web Audio API — realistic multi-layered audio
class SoundSystem {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.masterGain = null;
        this.engineOsc = null;
        this.engineGain = null;
        this.engineRunning = false;
        this.engineOsc2 = null;
        this.engineGain2 = null;
        this.engineFilter = null;
        this.engineFilter2 = null;
        this.engineRumbleGain = null;
        this.engineRumbleSrc = null;
        this.isCar = false;
        this.init();
    }

    init() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.3;
            this.masterGain.connect(this.ctx.destination);
        } catch (e) {
            this.enabled = false;
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    // --- Engine sound (multi-oscillator for realism) ---
    startEngine(isCar) {
        if (!this.enabled || this.engineRunning) return;
        this.resume();
        this.engineRunning = true;
        this.isCar = isCar || false;

        // Primary oscillator — fundamental engine tone
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.value = isCar ? 55 : 80;
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0.04;
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = isCar ? 300 : 400;
        this.engineFilter.Q.value = 2;
        this.engineOsc.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.masterGain);
        this.engineOsc.start();

        // Secondary oscillator — harmonic overtone
        this.engineOsc2 = this.ctx.createOscillator();
        this.engineOsc2.type = isCar ? 'square' : 'sawtooth';
        this.engineOsc2.frequency.value = isCar ? 110 : 160;
        this.engineGain2 = this.ctx.createGain();
        this.engineGain2.gain.value = 0.015;
        this.engineFilter2 = this.ctx.createBiquadFilter();
        this.engineFilter2.type = 'lowpass';
        this.engineFilter2.frequency.value = isCar ? 500 : 600;
        this.engineFilter2.Q.value = 1.5;
        this.engineOsc2.connect(this.engineFilter2);
        this.engineFilter2.connect(this.engineGain2);
        this.engineGain2.connect(this.masterGain);
        this.engineOsc2.start();

        // Rumble layer — filtered noise for exhaust texture
        const bufLen = this.ctx.sampleRate * 2;
        const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1);
        this.engineRumbleSrc = this.ctx.createBufferSource();
        this.engineRumbleSrc.buffer = noiseBuf;
        this.engineRumbleSrc.loop = true;
        this.engineRumbleGain = this.ctx.createGain();
        this.engineRumbleGain.gain.value = 0.008;
        const rumbleFilter = this.ctx.createBiquadFilter();
        rumbleFilter.type = 'bandpass';
        rumbleFilter.frequency.value = isCar ? 80 : 120;
        rumbleFilter.Q.value = 3;
        this.engineRumbleFilter = rumbleFilter;
        this.engineRumbleSrc.connect(rumbleFilter);
        rumbleFilter.connect(this.engineRumbleGain);
        this.engineRumbleGain.connect(this.masterGain);
        this.engineRumbleSrc.start();
    }

    updateEngine(speedPct) {
        if (!this.engineRunning || !this.engineOsc) return;
        const isCar = this.isCar;
        // Primary: frequency ramps with speed
        const baseFreq = isCar ? 55 : 80;
        const maxFreq = isCar ? 220 : 300;
        const freq = baseFreq + speedPct * (maxFreq - baseFreq);
        this.engineOsc.frequency.value = freq;
        this.engineFilter.frequency.value = (isCar ? 300 : 400) + speedPct * 600;
        this.engineGain.gain.value = 0.03 + speedPct * 0.05;

        // Secondary harmonic
        if (this.engineOsc2) {
            this.engineOsc2.frequency.value = freq * (isCar ? 2 : 2);
            this.engineFilter2.frequency.value = (isCar ? 500 : 600) + speedPct * 800;
            this.engineGain2.gain.value = 0.01 + speedPct * 0.03;
        }

        // Rumble gets louder at speed
        if (this.engineRumbleGain) {
            this.engineRumbleGain.gain.value = 0.005 + speedPct * 0.015;
            if (this.engineRumbleFilter) {
                this.engineRumbleFilter.frequency.value = (isCar ? 80 : 120) + speedPct * 200;
            }
        }
    }

    stopEngine() {
        if (!this.engineRunning) return;
        this.engineRunning = false;
        const nodes = [this.engineOsc, this.engineOsc2, this.engineRumbleSrc];
        for (const n of nodes) {
            if (n) { try { n.stop(); n.disconnect(); } catch (e) {} }
        }
        const gains = [this.engineGain, this.engineGain2, this.engineRumbleGain,
                       this.engineFilter, this.engineFilter2, this.engineRumbleFilter];
        for (const g of gains) {
            if (g) { try { g.disconnect(); } catch (e) {} }
        }
        this.engineOsc = this.engineOsc2 = this.engineRumbleSrc = null;
        this.engineGain = this.engineGain2 = this.engineRumbleGain = null;
        this.engineFilter = this.engineFilter2 = this.engineRumbleFilter = null;
    }

    // --- Gun sounds (realistic layered) ---
    playGunshot(gunId) {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;

        switch (gunId) {
            case 'pistol':
                this._gunPop(t, 0.08, 900, 150, 0.15);
                this._mechClick(t + 0.04, 0.08);
                break;
            case 'deagle':
                this._gunPop(t, 0.12, 500, 80, 0.3);
                this._noise(t, 0.08, 0.12);
                this._shellCasing(t + 0.06);
                break;
            case 'shotgun':
                this._gunPop(t, 0.15, 300, 60, 0.35);
                this._noise(t, 0.12, 0.2);
                this._shellCasing(t + 0.1);
                this._lowBoom(t, 0.1, 100, 0.12);
                break;
            case 'smg':
                this._gunPop(t, 0.035, 1400, 500, 0.07);
                this._mechClick(t + 0.015, 0.02);
                break;
            case 'ak47':
                this._gunPop(t, 0.06, 600, 120, 0.2);
                this._noise(t, 0.04, 0.08);
                this._shellCasing(t + 0.04);
                break;
            case 'm16':
                this._gunPop(t, 0.05, 800, 250, 0.15);
                this._mechClick(t + 0.02, 0.03);
                break;
            case 'sniper':
                this._gunPop(t, 0.25, 200, 30, 0.35);
                this._noise(t, 0.2, 0.18);
                this._sonicCrack(t + 0.02);
                this._shellCasing(t + 0.15);
                break;
            case 'minigun':
                this._gunPop(t, 0.025, 1800, 700, 0.05);
                break;
            case 'rpg':
                this._rocketLaunch(t);
                break;
            case 'flamethrower':
                this._flameBurst(t);
                break;
            case 'dualuzis':
                this._gunPop(t, 0.03, 1200, 500, 0.06);
                this._mechClick(t + 0.01, 0.015);
                break;
            case 'crossbow':
                this._bowRelease(t);
                break;
            case 'destroyer':
                this._missileLaunch(t);
                break;
            case 'laser':
                this._laserZap(t);
                break;
            case 'grenade':
                this._grenadeLaunch(t);
                break;
            case 'plasma':
                this._plasmaBlast(t);
                break;
            case 'railgun':
                this._railgunFire(t);
                break;
            case 'icegun': this._iceCrystal(t); break;
            case 'thunderstaff': this._thunderCrack(t); break;
            case 'acidlauncher': this._acidSplash(t); break;
            case 'boomerang': this._boomerangWhoosh(t); break;
            case 'shuriken': this._shurikenThrow(t); break;
            case 'gravitygun': this._gravityPulse(t); break;
            default:
                this._gunPop(t, 0.06, 800, 200, 0.12);
        }
    }

    // Realistic gunshot pop — percussive transient + body + tail
    _gunPop(t, duration, freqStart, freqEnd, vol) {
        // Sharp transient click
        const click = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();
        click.type = 'square';
        click.frequency.setValueAtTime(freqStart * 2, t);
        click.frequency.exponentialRampToValueAtTime(freqStart, t + 0.005);
        clickGain.gain.setValueAtTime(vol * 0.8, t);
        clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.01);
        click.connect(clickGain);
        clickGain.connect(this.masterGain);
        click.start(t);
        click.stop(t + 0.015);

        // Body tone
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freqStart, t);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
        gain.gain.setValueAtTime(vol, t + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + duration);
    }

    // Mechanical click (bolt cycling)
    _mechClick(t, dur) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(3000, t);
        osc.frequency.exponentialRampToValueAtTime(1000, t + dur);
        gain.gain.setValueAtTime(0.03, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + dur);
    }

    // Shell casing tinkle
    _shellCasing(t) {
        const notes = [4000, 5500, 3800];
        notes.forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = f;
            const st = t + i * 0.03;
            gain.gain.setValueAtTime(0.015, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.04);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(st);
            osc.stop(st + 0.05);
        });
    }

    // Low boom (sub-bass punch)
    _lowBoom(t, dur, freq, vol) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(20, t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + dur);
    }

    // Supersonic crack (sniper)
    _sonicCrack(t) {
        this._noise(t, 0.03, 0.25);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(5000, t);
        osc.frequency.exponentialRampToValueAtTime(1000, t + 0.02);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.04);
    }

    // White noise burst
    _noise(t, duration, vol) {
        const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1);
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        src.connect(gain);
        gain.connect(this.masterGain);
        src.start(t);
    }

    // RPG — rocket motor whoosh + ignition pop
    _rocketLaunch(t) {
        // Ignition pop
        this._lowBoom(t, 0.08, 150, 0.2);
        // Rising whoosh (rocket motor)
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(300, t);
        filter.frequency.exponentialRampToValueAtTime(2000, t + 0.3);
        filter.Q.value = 1;
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(600, t + 0.15);
        osc.frequency.exponentialRampToValueAtTime(300, t + 0.4);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.setValueAtTime(0.15, t + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.4);
        // Exhaust noise
        this._noise(t + 0.02, 0.35, 0.15);
    }

    // Flamethrower — hissing gas + crackle
    _flameBurst(t) {
        // Gas hiss (filtered noise)
        const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.08));
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 800 + Math.random() * 400;
        filter.Q.value = 2;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(t);
        // Low crackle
        const osc = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 80 + Math.random() * 80;
        g2.gain.setValueAtTime(0.03, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.connect(g2);
        g2.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.06);
    }

    // Crossbow — string release twang + bolt whistle
    _bowRelease(t) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.18);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.2);
        // Bolt whistle
        const w = this.ctx.createOscillator();
        const wg = this.ctx.createGain();
        w.type = 'sine';
        w.frequency.setValueAtTime(2000, t + 0.02);
        w.frequency.exponentialRampToValueAtTime(4000, t + 0.1);
        wg.gain.setValueAtTime(0.02, t + 0.02);
        wg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        w.connect(wg);
        wg.connect(this.masterGain);
        w.start(t + 0.02);
        w.stop(t + 0.12);
    }

    // Destroyer heat-seeking missile
    _missileLaunch(t) {
        this._lowBoom(t, 0.06, 200, 0.15);
        this._noise(t + 0.03, 0.3, 0.12);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, t + 0.03);
        osc.frequency.exponentialRampToValueAtTime(1200, t + 0.2);
        osc.frequency.exponentialRampToValueAtTime(600, t + 0.35);
        gain.gain.setValueAtTime(0.08, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t + 0.03);
        osc.stop(t + 0.35);
    }

    // Laser — sci-fi zap with harmonics
    _laserZap(t) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(4000, t);
        osc.frequency.exponentialRampToValueAtTime(800, t + 0.06);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.08);
        // Harmonic sizzle
        const o2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        o2.type = 'square';
        o2.frequency.setValueAtTime(6000, t);
        o2.frequency.exponentialRampToValueAtTime(1500, t + 0.05);
        g2.gain.setValueAtTime(0.03, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        o2.connect(g2);
        g2.connect(this.masterGain);
        o2.start(t);
        o2.stop(t + 0.07);
    }

    // Grenade launcher — deep THOOMP + tube resonance
    _grenadeLaunch(t) {
        // Deep thump
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(250, t);
        osc.frequency.exponentialRampToValueAtTime(30, t + 0.25);
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.25);
        // Tube pop noise
        this._noise(t, 0.06, 0.1);
        // Metallic ring (launcher tube)
        const ring = this.ctx.createOscillator();
        const rg = this.ctx.createGain();
        ring.type = 'sine';
        ring.frequency.setValueAtTime(600, t + 0.01);
        ring.frequency.exponentialRampToValueAtTime(400, t + 0.15);
        rg.gain.setValueAtTime(0.04, t + 0.01);
        rg.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        ring.connect(rg);
        rg.connect(this.masterGain);
        ring.start(t + 0.01);
        ring.stop(t + 0.15);
    }

    // Plasma cannon — sci-fi charge + heavy wub release
    _plasmaBlast(t) {
        // Quick charge whine
        const charge = this.ctx.createOscillator();
        const cg = this.ctx.createGain();
        charge.type = 'sine';
        charge.frequency.setValueAtTime(200, t);
        charge.frequency.exponentialRampToValueAtTime(2000, t + 0.06);
        cg.gain.setValueAtTime(0.05, t);
        cg.gain.linearRampToValueAtTime(0.15, t + 0.06);
        cg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        charge.connect(cg);
        cg.connect(this.masterGain);
        charge.start(t);
        charge.stop(t + 0.1);
        // Heavy bass release
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, t + 0.06);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.35);
        gain.gain.setValueAtTime(0.25, t + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t + 0.06);
        osc.stop(t + 0.35);
        // Electric sizzle
        const o2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        o2.type = 'sawtooth';
        o2.frequency.setValueAtTime(3000, t + 0.06);
        o2.frequency.exponentialRampToValueAtTime(500, t + 0.2);
        g2.gain.setValueAtTime(0.06, t + 0.06);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o2.connect(g2);
        g2.connect(this.masterGain);
        o2.start(t + 0.06);
        o2.stop(t + 0.2);
    }

    // Railgun — magnetic charge + hypersonic crack
    _railgunFire(t) {
        // Magnetic charge buildup
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(100, t);
        osc.frequency.exponentialRampToValueAtTime(6000, t + 0.12);
        gain.gain.setValueAtTime(0.03, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.35);
        // Hypersonic crack at peak
        this._noise(t + 0.1, 0.08, 0.3);
        // Electrical discharge
        const zap = this.ctx.createOscillator();
        const zg = this.ctx.createGain();
        zap.type = 'square';
        zap.frequency.setValueAtTime(8000, t + 0.1);
        zap.frequency.exponentialRampToValueAtTime(2000, t + 0.15);
        zg.gain.setValueAtTime(0.08, t + 0.1);
        zg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        zap.connect(zg);
        zg.connect(this.masterGain);
        zap.start(t + 0.1);
        zap.stop(t + 0.2);
        // Sub-bass impact
        this._lowBoom(t + 0.1, 0.15, 60, 0.2);
    }

    _iceCrystal(t) {
        if (!this.ctx) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(3000, t);
        o.frequency.exponentialRampToValueAtTime(2000, t + 0.15);
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        o.connect(g).connect(this.masterGain);
        o.start(t);
        o.stop(t + 0.2);
        // Tinkle
        const o2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(4500, t + 0.05);
        o2.frequency.exponentialRampToValueAtTime(3500, t + 0.12);
        g2.gain.setValueAtTime(0.06, t + 0.05);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        o2.connect(g2).connect(this.masterGain);
        o2.start(t + 0.05);
        o2.stop(t + 0.15);
    }

    _thunderCrack(t) {
        if (!this.ctx) return;
        // Crack
        const n = this.ctx.createBufferSource();
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
        n.buffer = buf;
        const gn = this.ctx.createGain();
        gn.gain.setValueAtTime(0.25, t);
        gn.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        n.connect(gn).connect(this.masterGain);
        n.start(t);
        // Rumble
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(80, t);
        o.frequency.exponentialRampToValueAtTime(30, t + 0.4);
        g.gain.setValueAtTime(0.2, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        o.connect(g).connect(this.masterGain);
        o.start(t);
        o.stop(t + 0.5);
    }

    _acidSplash(t) {
        if (!this.ctx) return;
        const n = this.ctx.createBufferSource();
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.15, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.3;
        n.buffer = buf;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 400;
        f.Q.value = 5;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        n.connect(f).connect(g).connect(this.masterGain);
        n.start(t);
    }

    _boomerangWhoosh(t) {
        if (!this.ctx) return;
        const n = this.ctx.createBufferSource();
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.3, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.2;
        n.buffer = buf;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(200, t);
        f.frequency.linearRampToValueAtTime(1000, t + 0.15);
        f.frequency.linearRampToValueAtTime(200, t + 0.3);
        f.Q.value = 3;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        n.connect(f).connect(g).connect(this.masterGain);
        n.start(t);
    }

    _shurikenThrow(t) {
        if (!this.ctx) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(1500, t);
        o.frequency.exponentialRampToValueAtTime(800, t + 0.04);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        o.connect(g).connect(this.masterGain);
        o.start(t);
        o.stop(t + 0.06);
    }

    _gravityPulse(t) {
        if (!this.ctx) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(60, t);
        o.frequency.exponentialRampToValueAtTime(200, t + 0.3);
        g.gain.setValueAtTime(0.15, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        o.connect(g).connect(this.masterGain);
        o.start(t);
        o.stop(t + 0.4);
    }

    // --- Explosion (multi-layered) ---
    playExplosion() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // Initial shockwave
        this._lowBoom(t, 0.5, 80, 0.4);
        // Fireball noise
        this._noise(t, 0.4, 0.3);
        // Debris rattle
        this._noise(t + 0.15, 0.3, 0.1);
        // Sub-bass rumble
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(50, t);
        osc.frequency.exponentialRampToValueAtTime(15, t + 0.6);
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.6);
    }

    // --- Crash (metal + glass + scrape) ---
    playCrash() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // Metal crunch
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(500, t);
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.3);
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.3);
        // Scraping
        this._noise(t, 0.3, 0.2);
        // Glass shatter (high frequency tinkles)
        for (let i = 0; i < 4; i++) {
            const g = this.ctx.createOscillator();
            const gg = this.ctx.createGain();
            g.type = 'sine';
            const st = t + 0.03 + i * 0.04;
            g.frequency.setValueAtTime(2000 + Math.random() * 3000, st);
            g.frequency.exponentialRampToValueAtTime(800 + Math.random() * 500, st + 0.08);
            gg.gain.setValueAtTime(0.05, st);
            gg.gain.exponentialRampToValueAtTime(0.001, st + 0.1);
            g.connect(gg);
            gg.connect(this.masterGain);
            g.start(st);
            g.stop(st + 0.12);
        }
        // Impact thud
        this._lowBoom(t, 0.15, 120, 0.2);
    }

    // --- Jump (suspension release) ---
    playJump() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(500, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.12);
        // Spring compression noise
        this._noise(t, 0.04, 0.05);
    }

    // --- Landing (suspension thud + tire chirp) ---
    playLanding() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // Suspension thud
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(180, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.12);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.12);
        // Tire chirp
        this._noise(t, 0.05, 0.08);
    }

    // --- Honk (two-tone car horn) ---
    playHonk() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(440, t);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.setValueAtTime(0.15, t + 0.2);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.3);
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(554, t);
        gain2.gain.setValueAtTime(0.12, t);
        gain2.gain.setValueAtTime(0.12, t + 0.2);
        gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc2.connect(gain2);
        gain2.connect(this.masterGain);
        osc2.start(t);
        osc2.stop(t + 0.3);
    }

    // --- Trick completed ---
    playTrick() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const notes = [523, 659, 784];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const st = t + i * 0.06;
            gain.gain.setValueAtTime(0.1, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(st);
            osc.stop(st + 0.14);
        });
    }

    // --- Enemy death ---
    playEnemyDeath() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.15);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.15);
    }

    // --- Round start ---
    playRoundStart() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const notes = [262, 330, 392, 523];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const st = t + i * 0.08;
            gain.gain.setValueAtTime(0.12, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.15);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(st);
            osc.stop(st + 0.15);
        });
    }

    // --- Boss warning ---
    playBossWarning() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        for (let i = 0; i < 3; i++) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 80;
            const st = t + i * 0.25;
            gain.gain.setValueAtTime(0.2, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.2);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(st);
            osc.stop(st + 0.2);
        }
    }

    // --- Ammo switch click ---
    playAmmoEmpty() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(200, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.1);
    }

    // --- Suspension bounce ---
    playSuspension(intensity) {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const vol = Math.min(0.1, (intensity || 0.5) * 0.1);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.08);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.08);
    }

    // --- Menu click ---
    playClick() {
        if (!this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 1000;
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.03);
    }

    // --- Wheelie loop (continuous tire screech while wheelie active) ---
    playWheelieLoop() {
        if (!this.ctx || !this.enabled || this.wheeliePlaying) return;
        this.resume();
        this.wheeliePlaying = true;
        // Filtered noise source for tire screech
        const bufLen = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        this.wheelieSrc = this.ctx.createBufferSource();
        this.wheelieSrc.buffer = buf;
        this.wheelieSrc.loop = true;
        this.wheelieFilter = this.ctx.createBiquadFilter();
        this.wheelieFilter.type = 'bandpass';
        this.wheelieFilter.frequency.value = 1200;
        this.wheelieFilter.Q.value = 4;
        this.wheelieGain = this.ctx.createGain();
        this.wheelieGain.gain.value = 0.025;
        this.wheelieSrc.connect(this.wheelieFilter);
        this.wheelieFilter.connect(this.wheelieGain);
        this.wheelieGain.connect(this.masterGain);
        this.wheelieSrc.start();
    }

    stopWheelieLoop() {
        if (!this.wheeliePlaying) return;
        this.wheeliePlaying = false;
        try {
            if (this.wheelieSrc) { this.wheelieSrc.stop(); this.wheelieSrc.disconnect(); }
            if (this.wheelieFilter) this.wheelieFilter.disconnect();
            if (this.wheelieGain) this.wheelieGain.disconnect();
        } catch (e) {}
        this.wheelieSrc = null;
        this.wheelieFilter = null;
        this.wheelieGain = null;
    }

    // --- Stoppie loop (brake screech during stoppie, higher pitched) ---
    playStoppieLoop() {
        if (!this.ctx || !this.enabled || this.stoppiePlaying) return;
        this.resume();
        this.stoppiePlaying = true;
        const bufLen = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        this.stoppieSrc = this.ctx.createBufferSource();
        this.stoppieSrc.buffer = buf;
        this.stoppieSrc.loop = true;
        this.stoppieFilter = this.ctx.createBiquadFilter();
        this.stoppieFilter.type = 'bandpass';
        this.stoppieFilter.frequency.value = 2200;
        this.stoppieFilter.Q.value = 5;
        this.stoppieGain = this.ctx.createGain();
        this.stoppieGain.gain.value = 0.03;
        this.stoppieSrc.connect(this.stoppieFilter);
        this.stoppieFilter.connect(this.stoppieGain);
        this.stoppieGain.connect(this.masterGain);
        this.stoppieSrc.start();
    }

    stopStoppieLoop() {
        if (!this.stoppiePlaying) return;
        this.stoppiePlaying = false;
        try {
            if (this.stoppieSrc) { this.stoppieSrc.stop(); this.stoppieSrc.disconnect(); }
            if (this.stoppieFilter) this.stoppieFilter.disconnect();
            if (this.stoppieGain) this.stoppieGain.disconnect();
        } catch (e) {}
        this.stoppieSrc = null;
        this.stoppieFilter = null;
        this.stoppieGain = null;
    }

    // --- Wind loop (rushing wind that scales with speed 0-1) ---
    playWindLoop(speed) {
        if (!this.ctx || !this.enabled || this.windPlaying) return;
        this.resume();
        this.windPlaying = true;
        const bufLen = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        this.windSrc = this.ctx.createBufferSource();
        this.windSrc.buffer = buf;
        this.windSrc.loop = true;
        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'bandpass';
        this.windFilter.frequency.value = 300 + speed * 1200;
        this.windFilter.Q.value = 1.5;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0.01 + speed * 0.06;
        this.windSrc.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(this.masterGain);
        this.windSrc.start();
    }

    updateWindLoop(speed) {
        if (!this.windPlaying || !this.windFilter || !this.windGain) return;
        this.windFilter.frequency.value = 300 + speed * 1200;
        this.windGain.gain.value = 0.01 + speed * 0.06;
    }

    stopWindLoop() {
        if (!this.windPlaying) return;
        this.windPlaying = false;
        try {
            if (this.windSrc) { this.windSrc.stop(); this.windSrc.disconnect(); }
            if (this.windFilter) this.windFilter.disconnect();
            if (this.windGain) this.windGain.disconnect();
        } catch (e) {}
        this.windSrc = null;
        this.windFilter = null;
        this.windGain = null;
    }

    // --- Brake squeal (single shot, high-pitched descending) ---
    playBrakeSqueal() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // High-pitched descending tire squeal
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(3500, t);
        osc.frequency.exponentialRampToValueAtTime(1200, t + 0.12);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2500;
        filter.Q.value = 3;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.15);
        // Tire noise layer
        this._noise(t, 0.08, 0.04);
    }

    // --- Combo complete (ascending chime, scales with multiplier 1-5) ---
    playComboComplete(multiplier) {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const mult = Math.max(1, Math.min(5, multiplier || 1));
        // More notes for higher multiplier
        const baseNotes = [523, 659, 784, 988, 1047];
        const noteCount = Math.min(mult + 1, baseNotes.length);
        for (let i = 0; i < noteCount; i++) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = baseNotes[i] * (1 + (mult - 1) * 0.1);
            const st = t + i * 0.07;
            gain.gain.setValueAtTime(0.08 + mult * 0.01, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.15);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(st);
            osc.stop(st + 0.18);
        }
        // Sparkle overtone on last note
        const sparkle = this.ctx.createOscillator();
        const sg = this.ctx.createGain();
        sparkle.type = 'sine';
        sparkle.frequency.value = baseNotes[noteCount - 1] * 2;
        const sparkleT = t + (noteCount - 1) * 0.07 + 0.03;
        sg.gain.setValueAtTime(0.04, sparkleT);
        sg.gain.exponentialRampToValueAtTime(0.001, sparkleT + 0.2);
        sparkle.connect(sg);
        sg.connect(this.masterGain);
        sparkle.start(sparkleT);
        sparkle.stop(sparkleT + 0.2);
    }

    // --- Obstacle whoosh (short bandpass noise sweep) ---
    playObstacleWhoosh() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.15));
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(400, t);
        filter.frequency.exponentialRampToValueAtTime(2000, t + 0.07);
        filter.frequency.exponentialRampToValueAtTime(600, t + 0.15);
        filter.Q.value = 2;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(t);
    }

    // --- Ramp launch (rising tone with mechanical spring character) ---
    playRampLaunch() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // Mechanical spring "boing"
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(800, t + 0.1);
        osc.frequency.exponentialRampToValueAtTime(500, t + 0.25);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.25);
        // Spring rattle
        const osc2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(1500, t);
        osc2.frequency.exponentialRampToValueAtTime(3000, t + 0.08);
        g2.gain.setValueAtTime(0.03, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc2.connect(g2);
        g2.connect(this.masterGain);
        osc2.start(t);
        osc2.stop(t + 0.1);
        // Launch whoosh noise
        this._noise(t, 0.12, 0.06);
    }

    // --- Weather ambience loop ---
    playWeatherAmbience(weather) {
        if (!this.ctx || !this.enabled || this.weatherPlaying) return;
        this.resume();
        this.weatherPlaying = true;
        this.weatherType = weather;

        const bufLen = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);

        this.weatherSrc = this.ctx.createBufferSource();
        this.weatherSrc.buffer = buf;
        this.weatherSrc.loop = true;

        this.weatherFilter = this.ctx.createBiquadFilter();
        this.weatherGain = this.ctx.createGain();

        // Additional nodes for storm rumble / fog drone
        this.weatherExtraOsc = null;
        this.weatherExtraGain = null;

        switch (weather) {
            case 'rain':
                this.weatherFilter.type = 'bandpass';
                this.weatherFilter.frequency.value = 3000;
                this.weatherFilter.Q.value = 0.8;
                this.weatherGain.gain.value = 0.04;
                break;
            case 'snow':
                this.weatherFilter.type = 'lowpass';
                this.weatherFilter.frequency.value = 800;
                this.weatherFilter.Q.value = 0.5;
                this.weatherGain.gain.value = 0.015;
                break;
            case 'storm':
                this.weatherFilter.type = 'bandpass';
                this.weatherFilter.frequency.value = 2000;
                this.weatherFilter.Q.value = 0.6;
                this.weatherGain.gain.value = 0.06;
                // Low rumble oscillator for thunder ambience
                this.weatherExtraOsc = this.ctx.createOscillator();
                this.weatherExtraGain = this.ctx.createGain();
                this.weatherExtraOsc.type = 'sine';
                this.weatherExtraOsc.frequency.value = 40;
                this.weatherExtraGain.gain.value = 0.04;
                this.weatherExtraOsc.connect(this.weatherExtraGain);
                this.weatherExtraGain.connect(this.masterGain);
                this.weatherExtraOsc.start();
                break;
            case 'sandstorm':
                this.weatherFilter.type = 'bandpass';
                this.weatherFilter.frequency.value = 400;
                this.weatherFilter.Q.value = 1.5;
                this.weatherGain.gain.value = 0.05;
                break;
            case 'fog':
                this.weatherFilter.type = 'lowpass';
                this.weatherFilter.frequency.value = 300;
                this.weatherFilter.Q.value = 1;
                this.weatherGain.gain.value = 0.012;
                // Quiet eerie drone
                this.weatherExtraOsc = this.ctx.createOscillator();
                this.weatherExtraGain = this.ctx.createGain();
                this.weatherExtraOsc.type = 'sine';
                this.weatherExtraOsc.frequency.value = 65;
                this.weatherExtraGain.gain.value = 0.02;
                this.weatherExtraOsc.connect(this.weatherExtraGain);
                this.weatherExtraGain.connect(this.masterGain);
                this.weatherExtraOsc.start();
                break;
            default:
                this.weatherFilter.type = 'bandpass';
                this.weatherFilter.frequency.value = 2000;
                this.weatherFilter.Q.value = 1;
                this.weatherGain.gain.value = 0.02;
        }

        this.weatherSrc.connect(this.weatherFilter);
        this.weatherFilter.connect(this.weatherGain);
        this.weatherGain.connect(this.masterGain);
        this.weatherSrc.start();
    }

    stopWeatherAmbience() {
        if (!this.weatherPlaying) return;
        this.weatherPlaying = false;
        try {
            if (this.weatherSrc) { this.weatherSrc.stop(); this.weatherSrc.disconnect(); }
            if (this.weatherFilter) this.weatherFilter.disconnect();
            if (this.weatherGain) this.weatherGain.disconnect();
            if (this.weatherExtraOsc) { this.weatherExtraOsc.stop(); this.weatherExtraOsc.disconnect(); }
            if (this.weatherExtraGain) this.weatherExtraGain.disconnect();
        } catch (e) {}
        this.weatherSrc = null;
        this.weatherFilter = null;
        this.weatherGain = null;
        this.weatherExtraOsc = null;
        this.weatherExtraGain = null;
        this.weatherType = null;
    }

    // --- Trick activate (short upward sweep whoosh for combo key press) ---
    playTrickActivate() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.exponentialRampToValueAtTime(1600, t + 0.08);
        gain.gain.setValueAtTime(0.07, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.1);
        // Brief noise whoosh
        const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.06));
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 2000;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.03, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(this.masterGain);
        src.start(t);
    }

    // --- Health low warning (repeating low beep when health is 1) ---
    playHealthLow() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // Two quick warning beeps
        for (let i = 0; i < 2; i++) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = 220;
            const st = t + i * 0.2;
            gain.gain.setValueAtTime(0.08, st);
            gain.gain.setValueAtTime(0.08, st + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(st);
            osc.stop(st + 0.12);
        }
    }

    // --- Speed milestone (quick ascending arpeggio) ---
    playSpeedMilestone() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const notes = [880, 1109, 1319];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            const st = t + i * 0.05;
            gain.gain.setValueAtTime(0.07, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.1);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(st);
            osc.stop(st + 0.12);
        });
    }

    // --- Countdown beep (higher pitch on final beep when n===1) ---
    playCountdown(n) {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        const freq = (n <= 1) ? 880 : 440;
        const vol = (n <= 1) ? 0.12 : 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(vol, t);
        gain.gain.setValueAtTime(vol, t + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.15);
    }

    // --- Zombie growl (low rumbling growl when enemies spawn nearby) ---
    playZombieGrowl() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // Low rumbling oscillator
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60 + Math.random() * 20, t);
        osc.frequency.exponentialRampToValueAtTime(35, t + 0.5);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.setValueAtTime(0.08, t + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        filter.Q.value = 3;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
        // Guttural noise layer
        const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.4));
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const nf = this.ctx.createBiquadFilter();
        nf.type = 'bandpass';
        nf.frequency.value = 100;
        nf.Q.value = 5;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.03, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        src.connect(nf);
        nf.connect(ng);
        ng.connect(this.masterGain);
        src.start(t);
    }

    // --- Pickup (bright ascending double-note) ---
    playPickup() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // First note
        const osc1 = this.ctx.createOscillator();
        const g1 = this.ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.value = 880;
        g1.gain.setValueAtTime(0.1, t);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc1.connect(g1);
        g1.connect(this.masterGain);
        osc1.start(t);
        osc1.stop(t + 0.1);
        // Second note (higher)
        const osc2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.value = 1320;
        g2.gain.setValueAtTime(0.1, t + 0.08);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc2.connect(g2);
        g2.connect(this.masterGain);
        osc2.start(t + 0.08);
        osc2.stop(t + 0.18);
    }

    // --- Loop-de-loop complete (ascending whoosh + ding) ---
    playLoopComplete() {
        if (!this.ctx || !this.enabled) return;
        this.resume();
        const t = this.ctx.currentTime;
        // Ascending whoosh
        const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * 0.3));
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(300, t);
        filter.frequency.exponentialRampToValueAtTime(3000, t + 0.25);
        filter.Q.value = 2;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(t);
        // Completion ding
        const ding = this.ctx.createOscillator();
        const dg = this.ctx.createGain();
        ding.type = 'sine';
        ding.frequency.value = 1047;
        dg.gain.setValueAtTime(0.12, t + 0.2);
        dg.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        ding.connect(dg);
        dg.connect(this.masterGain);
        ding.start(t + 0.2);
        ding.stop(t + 0.5);
    }
}

// Global sound instance
const sound = new SoundSystem();
