import PartyDirectory from '../components/PartyDirectory';

export default function CustomersPage() {
  return (
    <PartyDirectory
      endpoint="/customers"
      entityLabel="Customer"
      subtitle="Manage B2B buyers, delivery addresses, and account contacts"
      writeRoles={['Admin', 'Sales']}
    />
  );
}
