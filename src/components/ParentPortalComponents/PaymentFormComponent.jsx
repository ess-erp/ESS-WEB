import ModalComponent from "../ButtonsComponents/ModalComponent";
import ParentCartComponent from "./ParentCartComponent";

// "Online Payment" modal opened from the student list. It shows the shopping-cart
// experience for the selected student. Props are unchanged from the previous version.
const PaymentFormComponent = ({ studentRow, isOpen, onClose, userId, onSuccess }) => {
  if (!isOpen || !studentRow) return null;
  return (
    <ModalComponent
      isOpen={isOpen}
      onClose={onClose}
      title="Online Payment"
      size="w-[95vw] max-w-6xl"
      maxHeight="90vh"
      body={<ParentCartComponent userId={userId} studentRow={studentRow} onPaid={onSuccess} />}
      buttons={[{ label: "Close", type: "red", onClick: onClose }]}
    />
  );
};

export default PaymentFormComponent;
