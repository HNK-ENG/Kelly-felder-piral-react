import PartError from './PartError'

export default function AccountFormUnavailable() {
  return (
    <PartError
      title="We couldn't load this form"
      message="It is temporarily unavailable. Your shopping bag is saved."
    />
  )
}
