import { createRoot } from 'react-dom/client'
import SignalOrb from './SignalOrb.jsx'
import LightTunnel from './LightTunnel.jsx'

export function mountTunnel(host) {
  const root = createRoot(host)
  return {
    paint(light) {
      root.render(<LightTunnel
        cableColor={light ? '#29695e' : '#82cfca'}
        pulseColor={light ? '#16473e' : '#e5fff8'}
        tunnelColor="#59bba9" tunnelOpacity={0.07}
        cableCount={42} speed={0.045} pulseSpeed={0.85}
        pulseDensity={0.36} flowDirection="inward" centerY={0.12}
        sway={0.18} bend={0.15} mouseStrength={0.045}
        clickSurge={false} opacity={light ? 0.48 : 0.7}
        lightMode={light} dpr={1} />)
    },
    dispose() { root.unmount() }
  }
}

const colors = {
  idle: ['#1459ee','#96dfff'],
  thinking: ['#5930eb','#d2baff'],
  listening: ['#007c7d','#96ffde'],
  speaking: ['#2852f5','#7ec9ff']
}

export function mountOrb(host) {
  const root = createRoot(host)
  return (state, readLevel) => {
    const [color, highlight] = colors[state]
    root.render(<SignalOrb state={state} color={color} highlight={highlight}
      size={204} level={state === 'speaking' ? readLevel : undefined}
      intensity={1.08} sensitivity={1.2} />)
  }
}
