-- Run against the intended database after reviewing a backup. No rows are deleted.

-- Existing columns are preserved; review their types/lengths before syncing.

-- Tables ending in _2 from the old sample are not used or modified.

SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.JNGrease_QuickBooksCustomers', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.[JNGrease_QuickBooksCustomers] (
    [CustomerId] VARCHAR(20) NOT NULL PRIMARY KEY,
    [CustomerName] VARCHAR(50) NULL,
    [OutstandingInvoiceCount] INT NULL,
    [MaxInvoiceAging] INT NULL,
    [Contact_FirstName] NVARCHAR(500) NULL,
    [Contact_LastName] NVARCHAR(500) NULL,
    [Customer_Is_Active] BIT NULL,
    [Telephone] NVARCHAR(50) NULL,
    [Email] NVARCHAR(500) NULL,
    [WebURL] NVARCHAR(1000) NULL,
    [Balance] DECIMAL(18,2) NULL,
    [Billing_Address_ID] NVARCHAR(50) NULL,
    [Billing_Address_1] NVARCHAR(1000) NULL,
    [Billing_Address_2] NVARCHAR(1000) NULL,
    [Billing_City] NVARCHAR(1000) NULL,
    [Billing_State] NVARCHAR(1000) NULL,
    [Billing_Zip] NVARCHAR(500) NULL,
    [Shipping_Address_ID] NVARCHAR(50) NULL,
    [Shipping_Address_1] NVARCHAR(1000) NULL,
    [Shipping_Address_2] NVARCHAR(1000) NULL,
    [Shipping_City] NVARCHAR(1000) NULL,
    [Shipping_State] NVARCHAR(1000) NULL,
    [Shipping_Zip] NVARCHAR(500) NULL
  );
END;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'CustomerName') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [CustomerName] VARCHAR(50) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'OutstandingInvoiceCount') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [OutstandingInvoiceCount] INT NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'MaxInvoiceAging') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [MaxInvoiceAging] INT NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Contact_FirstName') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Contact_FirstName] NVARCHAR(500) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Contact_LastName') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Contact_LastName] NVARCHAR(500) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Customer_Is_Active') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Customer_Is_Active] BIT NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Telephone') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Telephone] NVARCHAR(50) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Email') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Email] NVARCHAR(500) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'WebURL') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [WebURL] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Balance') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Balance] DECIMAL(18,2) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Billing_Address_ID') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Billing_Address_ID] NVARCHAR(50) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Billing_Address_1') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Billing_Address_1] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Billing_Address_2') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Billing_Address_2] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Billing_City') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Billing_City] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Billing_State') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Billing_State] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Billing_Zip') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Billing_Zip] NVARCHAR(500) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Shipping_Address_ID') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Shipping_Address_ID] NVARCHAR(50) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Shipping_Address_1') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Shipping_Address_1] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Shipping_Address_2') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Shipping_Address_2] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Shipping_City') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Shipping_City] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Shipping_State') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Shipping_State] NVARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksCustomers', N'Shipping_Zip') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksCustomers] ADD [Shipping_Zip] NVARCHAR(500) NULL;

IF OBJECT_ID(N'dbo.JNGrease_QuickBooksInvoices', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.[JNGrease_QuickBooksInvoices] (
    [TransactionId] VARCHAR(16) NOT NULL PRIMARY KEY,
    [QBTimeCreated] DATETIME NULL,
    [QBTimeModified] DATETIME NULL,
    [QBCustomerId] VARCHAR(20) NULL,
    [InvoiceNumber] VARCHAR(20) NULL,
    [QBTransactionDate] DATETIME NULL,
    [QBDueDate] DATETIME NULL,
    [InvoiceTerms] VARCHAR(20) NULL,
    [WorkOrder] VARCHAR(20) NULL,
    [InvoiceTotal] DECIMAL(18,0) NULL,
    [InvoiceBalance] DECIMAL(18,0) NULL,
    [IsPaid] BIT NULL,
    [Description] VARCHAR(MAX) NULL,
    [CreateDate] DATETIME NULL,
    [LastModifyDate] DATETIME NULL
  );
END;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'QBTimeCreated') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [QBTimeCreated] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'QBTimeModified') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [QBTimeModified] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'QBCustomerId') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [QBCustomerId] VARCHAR(20) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'InvoiceNumber') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [InvoiceNumber] VARCHAR(20) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'QBTransactionDate') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [QBTransactionDate] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'QBDueDate') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [QBDueDate] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'InvoiceTerms') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [InvoiceTerms] VARCHAR(20) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'WorkOrder') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [WorkOrder] VARCHAR(20) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'InvoiceTotal') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [InvoiceTotal] DECIMAL(18,0) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'InvoiceBalance') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [InvoiceBalance] DECIMAL(18,0) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'IsPaid') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [IsPaid] BIT NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'Description') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [Description] VARCHAR(MAX) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'CreateDate') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [CreateDate] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksInvoices', N'LastModifyDate') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksInvoices] ADD [LastModifyDate] DATETIME NULL;

IF OBJECT_ID(N'dbo.JNGrease_QuickBooksPayments', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.[JNGrease_QuickBooksPayments] (
    [TransactionID] VARCHAR(16) NOT NULL PRIMARY KEY,
    [QBTimeCreated] DATETIME NULL,
    [QBTimeModified] DATETIME NULL,
    [QBCustomerId] VARCHAR(20) NULL,
    [AccountsReceivableRef] VARCHAR(200) NULL,
    [QBTransactionDate] DATETIME NULL,
    [PaymentTotal] DECIMAL(18,0) NULL,
    [PaymentMethod] VARCHAR(200) NULL,
    [PaymentMemo] VARCHAR(1000) NULL,
    [DepositRef] VARCHAR(200) NULL,
    [RelatedTransactionID] VARCHAR(16) NULL,
    [RelatedTransactionType] VARCHAR(20) NULL,
    [RelatedTransactionDate] DATETIME NULL,
    [RelatedRefNumber] VARCHAR(20) NULL,
    [RelatedBalance] DECIMAL(18,0) NULL,
    [RelatedAmount] DECIMAL(18,0) NULL
  );
END;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'QBTimeCreated') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [QBTimeCreated] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'QBTimeModified') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [QBTimeModified] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'QBCustomerId') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [QBCustomerId] VARCHAR(20) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'AccountsReceivableRef') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [AccountsReceivableRef] VARCHAR(200) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'QBTransactionDate') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [QBTransactionDate] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'PaymentTotal') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [PaymentTotal] DECIMAL(18,0) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'PaymentMethod') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [PaymentMethod] VARCHAR(200) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'PaymentMemo') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [PaymentMemo] VARCHAR(1000) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'DepositRef') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [DepositRef] VARCHAR(200) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'RelatedTransactionID') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [RelatedTransactionID] VARCHAR(16) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'RelatedTransactionType') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [RelatedTransactionType] VARCHAR(20) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'RelatedTransactionDate') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [RelatedTransactionDate] DATETIME NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'RelatedRefNumber') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [RelatedRefNumber] VARCHAR(20) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'RelatedBalance') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [RelatedBalance] DECIMAL(18,0) NULL;

IF COL_LENGTH(N'dbo.JNGrease_QuickBooksPayments', N'RelatedAmount') IS NULL
  ALTER TABLE dbo.[JNGrease_QuickBooksPayments] ADD [RelatedAmount] DECIMAL(18,0) NULL;

IF OBJECT_ID(N'dbo.JNGrease_QuickBooksSyncLog', N'U') IS NULL
  CREATE TABLE dbo.JNGrease_QuickBooksSyncLog (
    SyncLogID BIGINT IDENTITY PRIMARY KEY,
    LastUpdateDate DATETIME2(3) NOT NULL,
    LogMessage NVARCHAR(MAX) NULL
  );

COMMIT TRANSACTION;
