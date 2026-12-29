import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import { type PointerEvent, type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { isRemoteApiMode } from '@/data';
import { useAuthStore } from '@/state/authStore';

const WORDS = ['one tap away.', 'zero chaos.', 'found faster.'];
const PIPELINE = [
  'Spot standout applicants',
  'Trace every career journey',
  'Keep the pipeline moving',
  'Book interviews',
  'Compare your shortlist',
  'See what hiring is telling you',
];
const BUBBLES = Array.from({ length: 16 }, (_, i) => ({
  id: `bubble-${i}`,
  index: i,
  size: 8 + ((i * 7) % 28),
  left: `${(i * 37) % 100}%`,
}));
const SPARK_ANGLES = Array.from({ length: 10 }, (_, i) => i * 36);
const HEADLINE_CHARS = Array.from('Great people,').map((ch, idx) => ({
  id: `char-${idx}-${ch}`,
  ch,
  idx,
}));
const MARQUEE_ITEMS = [
  ...PIPELINE.map((label) => ({ id: `a-${label}`, label })),
  ...PIPELINE.map((label) => ({ id: `b-${label}`, label })),
];
const BLOBS = [
  { color: '#4f8fe6', pos: 'left-[-10%] top-[-8%]', x: [0, 180, 40, 0], y: [0, 90, 220, 0] },
  { color: '#e8b84a', pos: 'right-[-8%] top-[18%]', x: [0, -200, -60, 0], y: [0, 160, -40, 0] },
  { color: '#8b7cf6', pos: 'left-[30%] bottom-[-18%]', x: [0, 140, -180, 0], y: [0, -160, -60, 0] },
];

/** Aurora blobs, rising water bubbles and a glow that follows the pointer. */
function Backdrop({ calm }: { calm: boolean }) {
  const x = useSpring(useMotionValue(-600), { stiffness: 90, damping: 20 });
  const y = useSpring(useMotionValue(-600), { stiffness: 90, damping: 20 });

  useEffect(() => {
    const move = (e: globalThis.PointerEvent) => {
      x.set(e.clientX - 200);
      y.set(e.clientY - 200);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [x, y]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {BLOBS.map((b, i) => (
        <motion.div
          key={b.color}
          className={`absolute h-[46vmax] w-[46vmax] rounded-full opacity-55 blur-3xl ${b.pos}`}
          style={{ background: `radial-gradient(circle, ${b.color}, transparent 68%)` }}
          animate={calm ? undefined : { x: b.x, y: b.y, scale: [1, 1.25, 0.9, 1] }}
          transition={{ duration: 14 + i * 4, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
      {!calm && (
        <>
          <motion.div
            style={{ x, y }}
            className="absolute h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.95),transparent_65%)]"
          />
          {BUBBLES.map((b) => (
            <motion.span
              key={b.id}
              className="absolute bottom-[-60px] rounded-full border border-white/90 bg-white/30"
              style={{ left: b.left, width: b.size, height: b.size }}
              animate={{
                y: [0, -1300],
                x: [0, b.index % 2 ? 50 : -50, 0],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 9 + (b.index % 6) * 2,
                delay: b.index * 0.6,
                repeat: Infinity,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}

/** Burst of gold sparks wherever the visitor clicks. */
function ClickSparks() {
  const [sparks, setSparks] = useState<{ id: number; x: number; y: number }[]>([]);

  useEffect(() => {
    const down = (e: globalThis.PointerEvent) =>
      setSparks((s) => [...s, { id: e.timeStamp, x: e.clientX, y: e.clientY }]);
    window.addEventListener('pointerdown', down);
    return () => window.removeEventListener('pointerdown', down);
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {sparks.map((s) => (
        <div key={s.id} className="absolute" style={{ left: s.x, top: s.y }}>
          {SPARK_ANGLES.map((angle) => (
            <span key={angle} className="absolute" style={{ transform: `rotate(${angle}deg)` }}>
              <motion.span
                className="block h-[3px] w-3 rounded-full bg-[#B88920]"
                initial={{ x: 6, opacity: 1, scaleX: 1 }}
                animate={{ x: 46, opacity: 0, scaleX: 0.2 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                onAnimationComplete={
                  angle === 0
                    ? () => setSparks((all) => all.filter((a) => a.id !== s.id))
                    : undefined
                }
              />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Pulls its child toward the pointer, then springs back. */
function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const x = useSpring(0, { stiffness: 200, damping: 12 });
  const y = useSpring(0, { stiffness: 200, damping: 12 });

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.18);
    y.set((e.clientY - r.top - r.height / 2) * 0.35);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div onPointerMove={move} onPointerLeave={reset} className={className}>
      <motion.div style={{ x, y }} whileTap={{ scale: 0.94 }}>
        {children}
      </motion.div>
    </div>
  );
}

/** 3D tilt card with a spinning light beam around its border. */
function TiltCard({ children, from, calm }: { children: ReactNode; from: number; calm: boolean }) {
  const rotateX = useSpring(0, { stiffness: 160, damping: 16 });
  const rotateY = useSpring(0, { stiffness: 160, damping: 16 });

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (calm || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 14);
    rotateX.set(((e.clientY - r.top) / r.height - 0.5) * -14);
  };
  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      initial={{ x: from, y: 80, rotate: from / 20 }}
      animate={{ x: 0, y: 0, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 90, damping: 13, delay: 0.5 }}
    >
      <motion.div
        onPointerMove={move}
        onPointerLeave={reset}
        style={{ rotateX, rotateY, transformPerspective: 900 }}
        className="relative h-full"
      >
        <SpotlightCard
          as="section"
          className="flex h-full flex-col justify-between gap-6 rounded-[26px] p-6 sm:p-7"
        >
          {children}
        </SpotlightCard>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px] p-[2.5px]"
          style={{
            mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
          }}
        >
          <motion.div
            className="absolute top-1/2 left-1/2 aspect-square w-[220%]"
            style={{
              x: '-50%',
              y: '-50%',
              background:
                'conic-gradient(transparent 0 70%, #4f8fe6 82%, #ffd978 92%, transparent 100%)',
            }}
            animate={calm ? undefined : { rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

function Marquee({ reverse, calm }: { reverse?: boolean; calm: boolean }) {
  return (
    <motion.div
      className="flex w-max py-1.5"
      animate={calm ? undefined : { x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] }}
      transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}
    >
      {[0, 1].map((copy) => (
        <ul key={copy} aria-hidden={copy === 1 || reverse} className="flex gap-3 pr-3">
          {MARQUEE_ITEMS.map((item) => (
            <li
              key={`${copy}-${item.id}`}
              className="crystal-well rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-ink"
            >
              {item.label}
            </li>
          ))}
        </ul>
      ))}
    </motion.div>
  );
}

function CardBody(props: { title: string; text: ReactNode; points: string[]; dot: string }) {
  return (
    <div>
      <h2 className="text-3xl font-bold text-ink">{props.title}</h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-secondary">{props.text}</p>
      <ul className="mt-4 flex flex-col gap-1.5 text-xs text-ink-secondary">
        {props.points.map((point) => (
          <li key={point} className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full ${props.dot}`} aria-hidden="true" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LandingPage() {
  const admin = useAuthStore((s) => s.admin);
  const token = useAuthStore((s) => s.token);
  const isSignedIn = Boolean(token && admin);
  const adminPath = isSignedIn ? '/applicants' : '/login';

  const calm = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll();
  const [word, setWord] = useState(0);

  useEffect(() => {
    if (calm) return;
    const id = window.setInterval(() => setWord((w) => (w + 1) % WORDS.length), 2400);
    return () => window.clearInterval(id);
  }, [calm]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
        <Backdrop calm={calm} />
        {!calm && <ClickSparks />}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress }}
          className="fixed inset-x-0 top-0 z-40 h-1 origin-left bg-gradient-to-r from-[#2b5889] via-[#8b7cf6] to-[#e8b84a]"
        />

        <motion.header
          className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6"
          initial={{ y: -120 }}
          animate={{ y: 0 }}
          transition={{ type: 'spring', stiffness: 130, damping: 12 }}
        >
          <GlassSurface
            refraction
            className="flex items-center justify-between gap-3 rounded-[22px] px-4 py-3 sm:px-5"
          >
            <div className="flex items-center gap-3">
              <motion.img
                src={`${import.meta.env.BASE_URL}logo.png`}
                alt="TalentTap logo"
                className="h-10 w-10 rounded-[12px] border border-white/80 bg-white/55 object-contain p-1"
                whileHover={{ rotate: [0, -18, 18, -8, 0], scale: 1.25 }}
              />
              <div>
                <div className="text-[16px] leading-tight font-semibold text-ink">TalentTap</div>
                <div className="text-[11px] font-medium text-ink-secondary">
                  Hiring at TimeTappers
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full border border-white/80 bg-white/40 px-2.5 py-1 text-[11px] font-medium text-ink-secondary sm:inline-flex">
                {isRemoteApiMode ? 'Live data' : 'Sample data'}
              </span>
              <Magnetic>
                <Link to={adminPath}>
                  <Button variant="tactile" size="sm">
                    <span>{isSignedIn ? 'Dashboard' : 'Sign in'}</span>
                  </Button>
                </Link>
              </Magnetic>
            </div>
          </GlassSurface>
        </motion.header>

        <main className="flex flex-1 flex-col justify-center py-12 sm:py-16">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <h1
              aria-label="Great people, one tap away."
              className="mt-5 text-[42px] leading-[1.05] font-bold text-ink sm:text-[76px]"
            >
              <span aria-hidden="true">
                <span className="block">
                  {HEADLINE_CHARS.map((item) => (
                    <motion.span
                      key={item.id}
                      className="inline-block whitespace-pre"
                      initial={{ opacity: 0, y: 60, rotateX: -90, filter: 'blur(12px)' }}
                      animate={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
                      transition={{ type: 'spring', damping: 11, delay: 0.15 + item.idx * 0.04 }}
                    >
                      {item.ch}
                    </motion.span>
                  ))}
                </span>
                <span className="block h-[1.2em] overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={WORDS[word]}
                      className="inline-block bg-clip-text pb-2 text-transparent"
                      style={{
                        backgroundImage: 'linear-gradient(90deg,#1e446e,#6d5ce7,#b88920,#1e446e)',
                        backgroundSize: '200% 100%',
                      }}
                      initial={{ y: '110%' }}
                      animate={{
                        y: '0%',
                        backgroundPosition: calm ? '0% 50%' : ['0% 50%', '200% 50%'],
                      }}
                      exit={{ y: '-110%' }}
                      transition={{
                        y: { type: 'spring', stiffness: 200, damping: 18 },
                        backgroundPosition: { duration: 3, repeat: Infinity, ease: 'linear' },
                      }}
                    >
                      {WORDS[word]}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
              Recruiters run the whole show from one dashboard. Candidates apply with zero sign-up.
            </p>
          </div>

          <div className="mx-auto mt-10 grid w-full max-w-4xl grid-cols-1 gap-6 px-4 md:grid-cols-2">
            <TiltCard from={-160} calm={calm}>
              <CardBody
                title="Run the pipeline"
                text="Every applicant on one dashboard. Review, book interviews, compare your shortlist and make the call."
                points={['Admins only', 'New applications show up instantly']}
                dot="bg-primary"
              />
              <Magnetic>
                <Link to={adminPath} className="block">
                  <Button variant="primary" size="lg" className="w-full justify-center">
                    <span>{isSignedIn ? 'Jump back in' : 'Recruiter sign in'}</span>
                  </Button>
                </Link>
              </Magnetic>
            </TiltCard>

            <TiltCard from={160} calm={calm}>
              <CardBody
                title="Join the crew"
                text={
                  <>
                    Send us your profile. It lands straight in{' '}
                    <strong className="text-ink">New</strong> on the recruiter dashboard.
                  </>
                }
                points={['No account, no password', 'Show off your skills, add your referral']}
                dot="bg-[#B88920]"
              />
              <Magnetic>
                <Link to="/apply" className="block">
                  <Button variant="tactile" size="lg" className="w-full justify-center">
                    <span>Apply now</span>
                  </Button>
                </Link>
              </Magnetic>
            </TiltCard>
          </div>

          <motion.div
            className="mt-16 -rotate-2"
            initial={{ scale: 0.7 }}
            whileInView={{ scale: 1 }}
            transition={{ type: 'spring', damping: 10 }}
          >
            <Marquee calm={calm} />
            <Marquee calm={calm} reverse />
          </motion.div>
        </main>

        <footer className="pb-4 text-center text-xs text-ink-secondary">
          TalentTap, made for hiring at TimeTappers
        </footer>
      </div>
    </MotionConfig>
  );
}
