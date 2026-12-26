import type { ObjectPool } from "@client/core/objectPool.ts";
import { MAX_PARTICLES, MAX_POPUPS, type Particle, type WorldPopup } from "@client/core/engineHelpers.ts";

export interface ParticleHost {
  particles: Particle[];
  particleCursor: number;
  popups: WorldPopup[];
  popupPool: ObjectPool<WorldPopup>;
}

export function allocParticle(host: ParticleHost): Particle {
    const p = host.particles[host.particleCursor];
    host.particleCursor = (host.particleCursor + 1) % MAX_PARTICLES;
    return p;
  }

export function spawnShards(
    host: ParticleHost,
    x: number,
    y: number,
    count: number,
    primary: string,
    secondary: string,
    accent: string,
    biasX: number
  ) {
    for (let i = 0; i < count; i++) {
      const p = allocParticle(host);
      p.active = true;
      p.shape = 'shard';
      p.x = x + (Math.random() - 0.5) * 16;
      p.y = y + (Math.random() - 0.5) * 16;
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 165;
      p.vx = Math.cos(ang) * spd + biasX * (35 + Math.random() * 45);
      p.vy = Math.sin(ang) * spd - 95 - Math.random() * 60;
      p.maxLife = 0.34 + Math.random() * 0.32;
      p.life = p.maxLife;
      p.size = 5 + Math.floor(Math.random() * 5);
      p.endSize = 2;
      p.gravity = 520;
      p.drag = 0.965;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 18;
      p.color = i % 3 === 0 ? secondary : primary;
      p.accentColor = accent;
    }
  }

export function spawnSparks(host: ParticleHost, x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const p = allocParticle(host);
      p.active = true;
      p.shape = 'spark';
      p.x = x + (Math.random() - 0.5) * 12;
      p.y = y + (Math.random() - 0.5) * 12;
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 180;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 45;
      p.maxLife = 0.18 + Math.random() * 0.22;
      p.life = p.maxLife;
      p.size = 3 + Math.floor(Math.random() * 3);
      p.endSize = 1;
      p.gravity = 160;
      p.drag = 0.92;
      p.rot = 0;
      p.vRot = 0;
      p.color = color;
      p.accentColor = '#ffffff';
    }
  }

export function spawnDust(host: ParticleHost, x: number, y: number, count: number, color: string) {
    for (let i = 0; i < count; i++) {
      const p = allocParticle(host);
      p.active = true;
      p.shape = 'dust';
      p.x = x + (Math.random() - 0.5) * 18;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = (Math.random() - 0.5) * 75;
      p.vy = -18 - Math.random() * 48;
      p.maxLife = 0.28 + Math.random() * 0.22;
      p.life = p.maxLife;
      p.size = 5 + Math.floor(Math.random() * 4);
      p.endSize = 8;
      p.gravity = -18;
      p.drag = 0.9;
      p.rot = 0;
      p.vRot = 0;
      p.color = color;
      p.accentColor = color;
    }
  }

export function spawnRing(host: ParticleHost, x: number, y: number, maxRadius: number, color: string, duration = 0.26) {
    const p = allocParticle(host);
    p.active = true;
    p.shape = 'ring';
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.maxLife = duration;
    p.life = duration;
    p.size = 6;
    p.endSize = maxRadius;
    p.gravity = 0;
    p.drag = 1;
    p.rot = 0;
    p.vRot = 0;
    p.color = color;
    p.accentColor = '#ffffff';
  }

export function spawnPlus(host: ParticleHost, x: number, y: number, color: string) {
    const p = allocParticle(host);
    p.active = true;
    p.shape = 'plus';
    p.x = x + (Math.random() - 0.5) * 24;
    p.y = y + (Math.random() - 0.5) * 16;
    p.vx = (Math.random() - 0.5) * 14;
    p.vy = -24 - Math.random() * 20;
    p.maxLife = 0.48 + Math.random() * 0.25;
    p.life = p.maxLife;
    p.size = 5;
    p.endSize = 5;
    p.gravity = -10;
    p.drag = 0.97;
    p.rot = 0;
    p.vRot = 0;
    p.color = color;
    p.accentColor = '#ffffff';
  }

export function spawnPopup(host: ParticleHost, x: number, y: number, text: string, color: string) {
    if (host.popups.length >= MAX_POPUPS) {
      const oldest = host.popups.shift();
      if (oldest) host.popupPool.release(oldest);
    }
    const pop = host.popupPool.acquire();
    pop.x = x;
    pop.y = y;
    pop.vy = -34;
    pop.text = text;
    pop.color = color;
    pop.life = 1.05;
    pop.maxLife = 1.05;
    host.popups.push(pop);
  }
