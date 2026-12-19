import PartyDirectory from '../components/PartyDirectory';

export default function SuppliersPage() {
  return (
    <PartyDirectory
      endpoint="/suppliers"
      entityLabel="Supplier"
      subtitle="Manage approved vendors, procurement contacts, and fulfillment addresses"
      writeRoles={['Admin', 'Purchase']}
    />
  );
}
