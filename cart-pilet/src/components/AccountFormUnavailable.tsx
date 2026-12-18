import PartError from './PartError'

// Takes the place of user-pilet's login or register form on the checkout pages
// when that pilet couldn't be loaded.
export default function AccountFormUnavailable() {
  return (
    <PartError
      title="We couldn't load this form"
      message="It is temporarily unavailable. Your shopping bag is saved."
    />
  )
}
