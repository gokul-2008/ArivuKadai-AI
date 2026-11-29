import { useCallback, useEffect, useState } from 'react';
import { api } from './services/api';
import { Sidebar } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { CustomerModal } from './components/CustomerModal';
import { ManualTransactionModal } from './components/ManualTransactionModal';
import { ToastProvider, useToast } from './components/Toast';
import { StatCardsSkeleton, TableSkeleton } from './components/Skeleton';
import { DashboardPage } from './pages/DashboardPage';
import { CustomersPage } from './pages/CustomersPage';
import { CustomerDetailPage } from './pages/CustomerDetailPage';
import { LedgerPage } from './pages/LedgerPage';
import { DailySummaryPage } from './pages/DailySummaryPage';

function MainApp() {
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  const [dashboard, setDashboard] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [todaySummary, setTodaySummary] = useState(null);
  const [customerDetail, setCustomerDetail] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [globalError, setGlobalError] = useState(null);

  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [manualTxConfig, setManualTxConfig] = useState({
    open: false,
    customerId: '',
    type: 'CREDIT',
  });

  // Light / Dark Theme management
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('arivukadai_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('arivukadai_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const { showToast } = useToast();

  const refreshAll = useCallback(async () => {
    try {
      setGlobalError(null);
      const [dashRes, custRes, txRes, summaryRes] = await Promise.all([
        api.getDashboard(),
        api.getCustomers(searchQuery),
        api.getTransactions({ limit: 200 }),
        api.getTodaySummary(),
      ]);
      setDashboard(dashRes);
      setCustomers(custRes.customers || []);
      setTransactions(txRes.transactions || []);
      setTodaySummary(summaryRes);
    } catch (err) {
      const msg = err.message || 'Failed to connect to ArivuKadai AI backend.';
      setGlobalError(msg);
      showToast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, showToast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const openCustomerDetail = useCallback(async (customerId) => {
    setSelectedCustomerId(customerId);
    setActivePage('customer-detail');
    setIsDetailLoading(true);
    try {
      const detail = await api.getCustomerTransactions(customerId);
      setCustomerDetail(detail);
    } catch (err) {
      setGlobalError(err.message || 'Failed to load customer details.');
    } finally {
      setIsDetailLoading(false);
    }
  }, []);

  const handleTransactionSaved = useCallback(async () => {
    await refreshAll();
    if (selectedCustomerId && activePage === 'customer-detail') {
      const detail = await api.getCustomerTransactions(selectedCustomerId);
      setCustomerDetail(detail);
    }
  }, [refreshAll, selectedCustomerId, activePage]);

  const handleLoadDemoData = async () => {
    setIsSeeding(true);
    try {
      await api.seedDemoData(false);
      showToast('Sample Kirana shop records loaded successfully.', 'success');
      await refreshAll();
    } catch (err) {
      const msg = err.message || 'Failed to load sample data.';
      setGlobalError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleNavigate = (page) => {
    setActivePage(page);
    if (page !== 'customer-detail') {
      setSelectedCustomerId(null);
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage === 'customer-detail' ? 'customers' : activePage}
        onNavigate={handleNavigate}
        aiMode={dashboard?.ai_mode || 'local-fallback'}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <MobileNav
        activePage={activePage === 'customer-detail' ? 'customers' : activePage}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="main-area">
        {globalError && <div className="alert-error" style={{ marginBottom: 20 }}>{globalError}</div>}

        {isLoading && !dashboard ? (
          <div>
            <div className="page-header">
              <h1 className="page-title">Loading ArivuKadai AI...</h1>
            </div>
            <StatCardsSkeleton />
            <div className="card" style={{ marginTop: 24 }}>
              <TableSkeleton rows={4} cols={4} />
            </div>
          </div>
        ) : (
          <>
            {activePage === 'dashboard' && (
              <DashboardPage
                dashboard={dashboard}
                customers={customers}
                onTransactionSaved={handleTransactionSaved}
                onSelectCustomer={openCustomerDetail}
                onOpenAddCustomer={() => setShowCustomerModal(true)}
                onOpenManualTx={(customerId = '', type = 'CREDIT') =>
                  setManualTxConfig({ open: true, customerId: customerId ? String(customerId) : '', type })
                }
                onNavigate={handleNavigate}
                onLoadDemoData={handleLoadDemoData}
                isSeeding={isSeeding}
              />
            )}

            {activePage === 'customers' && (
              <CustomersPage
                customers={customers}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectCustomer={openCustomerDetail}
                onOpenAddCustomer={() => setShowCustomerModal(true)}
              />
            )}

            {activePage === 'customer-detail' && (
              <CustomerDetailPage
                detail={customerDetail}
                loading={isDetailLoading}
                onBack={() => handleNavigate('customers')}
                onRecordEntry={(customerId, type) =>
                  setManualTxConfig({ open: true, customerId: String(customerId), type })
                }
              />
            )}

            {activePage === 'ledger' && (
              <LedgerPage
                transactions={transactions}
                onOpenManualTx={() =>
                  setManualTxConfig({ open: true, customerId: '', type: 'CREDIT' })
                }
                onSelectCustomer={openCustomerDetail}
              />
            )}

            {activePage === 'summary' && (
              <DailySummaryPage
                summary={todaySummary}
                onSelectCustomer={openCustomerDetail}
              />
            )}
          </>
        )}
      </main>

      <CustomerModal
        isOpen={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        onCreated={refreshAll}
      />

      <ManualTransactionModal
        isOpen={manualTxConfig.open}
        customers={customers}
        defaultCustomerId={manualTxConfig.customerId}
        defaultType={manualTxConfig.type}
        onClose={() => setManualTxConfig((prev) => ({ ...prev, open: false }))}
        onSaved={handleTransactionSaved}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}
