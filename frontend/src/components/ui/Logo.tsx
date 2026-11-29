import logo from '../../assets/logo.png'
import logoDark from '../../assets/logo-dark.png'

/**
 * The official FitCheck logo (hanger + gradient wordmark). Two copies: dark mode gets a light-grey
 * hanger, because the logo's dark grey hanger would disappear on a dark page. Only one shows.
 * `className` sets the size (give it a height, e.g. "h-14"); the width follows.
 */
export default function Logo({ className = 'h-14' }: { className?: string }) {
  return (
    <>
      <img src={logo} alt="FitCheck" className={`w-auto dark:hidden ${className}`} />
      <img src={logoDark} alt="FitCheck" className={`hidden w-auto dark:block ${className}`} />
    </>
  )
}
