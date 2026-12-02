export default function Feedback({ children, tone = 'info' }) {
  return <div className={`df-feedback df-feedback--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>;
}
