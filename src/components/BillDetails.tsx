import { useStore } from '../store';

export default function BillDetails() {
  const { itemTotal, deliveryFee, platformFee, gst, toPay, cartCount } = useStore();

  return (
    <div className="bill">
      <h4>Bill details</h4>
      <div className="bill-row">
        <span>Item total</span>
        <span>₹{itemTotal}</span>
      </div>
      <div className="bill-row">
        <span>Delivery fee | {cartCount > 0 ? '1.5 kms' : '0 kms'}</span>
        <span>₹{deliveryFee}</span>
      </div>
      <div className="bill-row">
        <span>Platform fee</span>
        <span>₹{platformFee}</span>
      </div>
      <div className="bill-row">
        <span>GST and restaurant charges</span>
        <span>₹{gst}</span>
      </div>
      <div className="bill-row bill-total">
        <span>TO PAY</span>
        <span>₹{toPay}</span>
      </div>
    </div>
  );
}
