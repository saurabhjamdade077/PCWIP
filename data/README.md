# Synthetic & Raw Datasets

या डिरेक्टरीमध्ये PCWIP प्लॅटफॉर्मसाठी लागणारा सिंथेटिक (synthetic) सायबर क्राईम आणि विथड्रॉवल डेटा ठेवला जाईल.

### Planned Datasets:
1. **`synthetic_cyber_withdrawals.csv`**:
   - `transaction_id`: Unique transaction hash/ID
   - `timestamp`: Date and time of withdrawal
   - `atm_id`: ATM Identifier
   - `latitude` / `longitude`: Geographic coordinates of the withdrawal point
   - `amount`: Withdrawal amount in INR
   - `mule_account_risk_score`: Predictive risk score (0.0 to 1.0)
   - `is_suspicious_cluster`: Flag indicating high-density coordinated mule cashout
   - `city` / `zone`: Location metadata
