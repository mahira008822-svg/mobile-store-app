// Synthesizes a clean dual-tone phone ringtone using the browser Web Audio API
// with zero external audio assets or third-party dependencies.

class RingtoneController {
  private ctx: AudioContext | null = null;
  private intervalId: number | null = null;
  private activeNodes: Array<{ osc: OscillatorNode; gain: GainNode }> = [];
  private ringing = false;
  private muted = false;
  private unlockBound = false;
  private onAudioBlockedChange: ((blocked: boolean) => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private bindUnlockListener() {
    if (this.unlockBound || typeof window === "undefined") return;
    this.unlockBound = true;

    const unlock = () => {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx
          .resume()
          .then(() => {
            this.onAudioBlockedChange?.(false);
            if (this.ringing && !this.muted) {
              this.playRingBurst();
            }
          })
          .catch(() => {
            // Ignore resume failure
          });
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      this.unlockBound = false;
    };

    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
  }

  private stopActiveOscillators() {
    for (const node of this.activeNodes) {
      try {
        node.gain.gain.cancelScheduledValues(0);
        node.gain.gain.value = 0;
        node.osc.stop();
        node.osc.disconnect();
        node.gain.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
  }

  private scheduleTone(freq: number, startOffset: number, duration: number, peakGain: number) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || this.muted || !this.ringing) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.025);
    gain.gain.setValueAtTime(peakGain, now + Math.max(0.03, duration - 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);

    const entry = { osc, gain };
    this.activeNodes.push(entry);
    osc.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== entry);
    };
  }

  private playRingBurst() {
    if (!this.ringing || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      this.onAudioBlockedChange?.(true);
      this.bindUnlockListener();
      return;
    }

    this.onAudioBlockedChange?.(false);

    // Classic pleasant two-pulse harmonic ring cadence
    // Pulse 1
    this.scheduleTone(659.25, 0.0, 0.24, 0.11); // E5
    this.scheduleTone(880.0, 0.0, 0.24, 0.08);  // A5
    // Pulse 2
    this.scheduleTone(783.99, 0.28, 0.34, 0.11); // G5
    this.scheduleTone(1046.5, 0.28, 0.34, 0.08); // C6
    // Second short trill
    this.scheduleTone(659.25, 0.78, 0.22, 0.09);
    this.scheduleTone(880.0, 0.78, 0.22, 0.07);
    this.scheduleTone(783.99, 1.04, 0.36, 0.09);
    this.scheduleTone(1046.5, 1.04, 0.36, 0.07);
  }

  public start(options?: { muted?: boolean; onAudioBlocked?: (blocked: boolean) => void }) {
    this.stop();
    this.ringing = true;
    this.muted = Boolean(options?.muted);
    this.onAudioBlockedChange = options?.onAudioBlocked ?? null;

    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") {
      ctx
        .resume()
        .then(() => {
          this.onAudioBlockedChange?.(false);
          if (this.ringing && !this.muted) {
            this.playRingBurst();
          }
        })
        .catch(() => {
          this.onAudioBlockedChange?.(true);
          this.bindUnlockListener();
        });
    }

    if (!this.muted) {
      this.playRingBurst();
    }

    this.intervalId = window.setInterval(() => {
      if (this.ringing && !this.muted) {
        this.playRingBurst();
      }
    }, 2400);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopActiveOscillators();
      this.onAudioBlockedChange?.(false);
    } else if (this.ringing) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === "suspended") {
        ctx
          .resume()
          .then(() => {
            this.onAudioBlockedChange?.(false);
            this.playRingBurst();
          })
          .catch(() => {
            this.onAudioBlockedChange?.(true);
          });
      } else {
        this.playRingBurst();
      }
    }
  }

  public playAcceptChime() {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public stop() {
    this.ringing = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.stopActiveOscillators();
    this.onAudioBlockedChange?.(false);
    this.onAudioBlockedChange = null;
  }
}

export const ringtone = new RingtoneController();
