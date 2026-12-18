const { schemas } = require('./schema');
function mapEntity(entity, source) {
  if (!schemas[entity]) throw new Error(`Unsupported entity: ${entity}`);
  if (source.Id == null || String(source.Id).trim() === '') throw new Error(`${entity} is missing Id`);
  const common = {
    QBTimeCreated: source.MetaData?.CreateTime ?? null,
    QBTimeModified: source.MetaData?.LastUpdatedTime ?? null,
  };
  let fields;
  if (entity === 'Customer') {
    fields = {
      CustomerId: String(source.Id), CustomerName: source.FullyQualifiedName ?? source.DisplayName,
      Contact_FirstName: source.GivenName, Contact_LastName: source.FamilyName,
      Customer_Is_Active: source.Active, Telephone: source.PrimaryPhone?.FreeFormNumber,
      Email: source.PrimaryEmailAddr?.Address, WebURL: source.WebAddr?.URI,
      Balance: source.Balance,
    };
    for (const [prefix, addr] of [['Billing', source.BillAddr], ['Shipping', source.ShipAddr]]) {
      for (const [column, key] of Object.entries({ Address_ID: 'Id', Address_1: 'Line1',
        Address_2: 'Line2', Address_3: 'Line3', Address_4: 'Line4', Address_5: 'Line5',
        City: 'City', State: 'CountrySubDivisionCode', Zip: 'PostalCode', Country: 'Country' })) {
        fields[`${prefix}_${column}`] = addr?.[key];
      }
    }
  } else {
    fields = {
      TransactionId: String(source.Id), QBCustomerId: source.CustomerRef?.value,
      QBTransactionDate: source.TxnDate,
    };
    if (entity === 'Invoice') Object.assign(fields, {
      QBDueDate: source.DueDate, InvoiceTerms: source.SalesTermRef?.name,
      // QuickBooks can omit DocNumber when custom transaction numbering is disabled.
      InvoiceNumber: source.DocNumber ?? source.Id, InvoiceTotal: source.TotalAmt,
      InvoiceBalance: source.Balance, Description: source.CustomerMemo?.value,
      WorkOrder: source.CustomField?.find(field => field.Name === 'Work Order')?.StringValue,
      IsPaid: source.Balance == null ? null : Number(source.Balance) === 0,
      CreateDate: source.MetaData?.CreateTime,
      LastModifyDate: source.MetaData?.LastUpdatedTime ?? source.MetaData?.CreateTime,
    });
    else {
      const links = (source.Line ?? []).flatMap((line, lineIndex) =>
        (line.LinkedTxn ?? []).map(link => ({ ...link, LineIndex: lineIndex, Amount: line.Amount ?? null })));
      Object.assign(fields, {
        TransactionID: String(source.Id), QBCustomerId: source.CustomerRef?.value,
        QBTransactionDate: source.TxnDate, PaymentTotal: source.TotalAmt,
        AccountsReceivableRef: source.ARAccountRef?.value,
        PaymentMethod: source.PaymentMethodRef?.name ?? source.PaymentMethodRef?.value,
        DepositRef: source.DepositToAccountRef?.value,
        RelatedTransactionID: links[0]?.TxnId, RelatedTransactionType: links[0]?.TxnType,
        RelatedTransactionDate: links[0]?.TxnDate,
        RelatedRefNumber: source.PaymentRefNum,
        RelatedBalance: links[0]?.Balance,
        RelatedAmount: links[0]?.Amount,
        PaymentMemo: source.PrivateNote,
      });
    }
  }
  return Object.fromEntries(Object.keys(schemas[entity].columns).map(key => [key, ({ ...fields, ...common })[key] ?? null]));
}
module.exports = { mapEntity };
