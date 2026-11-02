-- Run setup.sql first in your chosen database. These queries are read-only.
SELECT * FROM dbo.JNGrease_QuickBooksSyncLog ORDER BY LastUpdateDate DESC;
SELECT * FROM dbo.JNGrease_QuickBooksCustomers;
SELECT * FROM dbo.JNGrease_QuickBooksInvoices;
SELECT * FROM dbo.JNGrease_QuickBooksPayments;

SELECT C.CustomerName, I.*
FROM dbo.JNGrease_QuickBooksCustomers AS C
JOIN dbo.JNGrease_QuickBooksInvoices AS I ON C.CustomerID = I.QBCustomerID;
