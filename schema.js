const text = (length = 1000) => ({ kind: 'text', length });
const varchar = (length = 1000) => ({ kind: 'varchar', length });
const money = { kind: 'money' };
const wholeMoney = { kind: 'wholeMoney' };
const timestamp = { kind: 'timestamp' };
const date = { kind: 'date' };
const common = {
  QBTimeCreated: timestamp, QBTimeModified: timestamp,
};
const address = prefix => ({
  [`${prefix}_Address_ID`]: text(50),
  [`${prefix}_Address_1`]: text(1000),
  [`${prefix}_Address_2`]: text(1000),
  [`${prefix}_City`]: text(1000),
  [`${prefix}_State`]: text(1000),
  [`${prefix}_Zip`]: text(500),
});
const schemas = {
  Customer: { table: 'JNGrease_QuickBooksCustomers', key: 'CustomerId', columns: {
    CustomerId: varchar(20), CustomerName: varchar(50),
    OutstandingInvoiceCount: { kind: 'int' }, MaxInvoiceAging: { kind: 'int' },
    Contact_FirstName: text(500), Contact_LastName: text(500), Customer_Is_Active: { kind: 'bit' },
    Telephone: text(50), Email: text(500), WebURL: text(1000), Balance: money,
    ...address('Billing'), ...address('Shipping'),
  }, writeColumns: [
    'CustomerId', 'CustomerName', 'Contact_FirstName', 'Contact_LastName', 'Customer_Is_Active',
    'Telephone', 'Email', 'WebURL', 'Balance', ...Object.keys(address('Billing')), ...Object.keys(address('Shipping')),
  ] },
  Invoice: { table: 'JNGrease_QuickBooksInvoices', key: 'TransactionId', columns: {
    TransactionId: varchar(16), ...common, QBCustomerId: varchar(20), InvoiceNumber: varchar(20),
    QBTransactionDate: timestamp, QBDueDate: timestamp, InvoiceTerms: varchar(20), WorkOrder: varchar(20),
    InvoiceTotal: wholeMoney, InvoiceBalance: wholeMoney, IsPaid: { kind: 'bit' }, Description: varchar('MAX'),
    CreateDate: timestamp, LastModifyDate: timestamp,
  } },
  Payment: { table: 'JNGrease_QuickBooksPayments', key: 'TransactionID', columns: {
    TransactionID: varchar(16), ...common, QBCustomerId: varchar(20), AccountsReceivableRef: varchar(200),
    QBTransactionDate: timestamp, PaymentTotal: wholeMoney, PaymentMethod: varchar(200),
    PaymentMemo: varchar(1000), DepositRef: varchar(200), RelatedTransactionID: varchar(16),
    RelatedTransactionType: varchar(20), RelatedTransactionDate: timestamp, RelatedRefNumber: varchar(20),
    RelatedBalance: wholeMoney, RelatedAmount: wholeMoney,
  } },
};
module.exports = { schemas };
