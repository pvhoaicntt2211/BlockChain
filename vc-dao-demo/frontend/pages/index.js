import { useState, useEffect, useRef, useCallback } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES, GOVERNOR_ABI, READONLY_PROVIDER_URL } from '../src/config/daoContracts';
import StatusToast from '../components/StatusToast';
import PermissionModal from '../components/PermissionModal';
// Removed unused CONTRACT_ADDRESSES and ABIs from page-level
import { formatNumber, formatTokenBalance } from '../utils/format';
import { useTokenHolders, useAutoReloadTokenHolders } from '../hooks/useTokenHolders';
import { useProposals } from '../hooks/useProposals';
import { useForceRefresh } from '../hooks/useForceRefresh';
import HoldersSection from '../components/HoldersSection';
import ProposalList from '../components/ProposalList';
import CreateProposalForm from '../components/CreateProposalForm';
import WinningProposals from '../components/WinningProposals';
import { useDaoNetwork } from '../hooks/useDaoNetwork';
import { useAutoReloadBalances } from '../hooks/useDaoBalances';
import { useTokenPurchase } from '../hooks/useTokenPurchase';
import { useProposalPermission } from '../hooks/useProposalPermission';
import { useDaoBalances } from '../hooks/useDaoBalances';
import DashboardStats from '../components/DashboardStats';
import InvestSection from '../components/InvestSection';
import RefundSection from '../components/RefundSection';
import HeaderBar from '../components/HeaderBar';
import FooterBar from '../components/FooterBar';
import WelcomeSection from '../components/WelcomeSection';
import { useTreasuryWithdraw } from '../hooks/useTreasuryWithdraw';
import { useTokenRefund } from '../hooks/useTokenRefund';



export default function Home() {
  const [account, setAccount] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [contracts, setContracts] = useState({});
  const [status, setStatus] = useState('');
  const { tokenBalance, treasuryBalance, loadBalances } = useDaoBalances(setStatus);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [cfrlBalance, setCfrlBalance] = useState('0'); // Sẽ được override bởi hook useDaoNetwork
  
  // Force refresh functionality
  useForceRefresh(contracts);
  const [isLoading, setIsLoading] = useState(false); // đặt trước khi dùng trong hooks khác
  
  // Token holders state managed by hook - MUST BE BEFORE useProposals
  const {
    tokenHolders,
    totalSupply,
    ownerAddress,
    ownerBalance,
    circulatingSupply,
    isLoadingHolders,
    hasLoadedHolders,
    loadTokenHolders
  } = useTokenHolders(setStatus);
  
  // Proposals managed by hook (cần isLoading và tokenHolders trước)  
  const { proposals, loadProposals, createProposal, voteOnProposal, executeProposal, getProposalStatus, getProposalCreatedTime, findWinningProposal, canUserVote, getUserOwnership, getVotingEligibility, getInvestmentRounds, getCurrentRound, canTradeTokens, shouldHideProposal, getVoterCount, refreshTrigger, reloadProposals, investmentRounds, endCurrentRound } = useProposals(
    contracts, 
    account, 
    setStatus, 
    setIsLoading, 
    (proposalId, voteResult) => {
      setVotedProposals(prev => new Set([...prev, proposalId]));
      
      // Nếu đề xuất thắng sớm, chuyển sang tab winners
      if (voteResult === 'early-win') {
        setTimeout(() => {
          setActiveTab('winners');
        }, 1500); // Delay một chút để user thấy thông báo
      }
    },
    () => {
      // Reset form sau khi tạo proposal thành công
      setNewProposal({
        title: '',
        description: '',
        recipient: '',
        amount: ''
      });
    },
    async () => {
      // Reload balances sau khi execute proposal
      await loadBalances(contracts.token, contracts.treasury, account);
    },
    (Array.isArray(tokenHolders) ? tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length : 0),
    tokenBalance,
    totalSupply
  );
  const [newProposal, setNewProposal] = useState({
    title: '',
    description: '',
    recipient: '',
    amount: ''
  });
  const [votedProposals, setVotedProposals] = useState(new Set()); // Track proposals user đã vote
  // Network & wallet management
  const dao = useDaoNetwork(setStatus);
  // Auto-reload balances and holders when dao.contracts or dao.account change
  useAutoReloadBalances(dao.contracts?.token, dao.contracts?.treasury, dao.account, loadBalances);
  useAutoReloadTokenHolders(dao.contracts?.token, dao.account, activeTab, loadTokenHolders);
  useEffect(() => {
    // Sync from hook to local state for minimal changes downstream
    setAccount(dao.account);
    setIsConnected(dao.isConnected);
    setContracts(dao.contracts);
    setCfrlBalance(dao.cfrlBalance);
  }, [dao.account, dao.isConnected, dao.contracts, dao.cfrlBalance]);

  const [governorOwner, setGovernorOwner] = useState(null);
  useEffect(() => {
    const loadGovernorOwner = async () => {
      try {
        const addr = CONTRACT_ADDRESSES.governor;
        const ro = new ethers.providers.JsonRpcProvider(READONLY_PROVIDER_URL);
        const code = await ro.getCode(addr);
        if (code && code !== '0x') {
          const reader = new ethers.Contract(addr, GOVERNOR_ABI, ro);
          const owner = await reader.owner();
          setGovernorOwner(owner);
          return;
        }
      } catch (e1) {
        console.error('Read-only owner fallback error:', e1);
      }
      try {
        if (dao.contracts?.governor) {
          const owner = await dao.contracts.governor.owner();
          setGovernorOwner(owner);
        }
      } catch (e2) {
        console.error('Error loading governor owner:', e2);
      }
    };
    loadGovernorOwner();
  }, [dao.contracts?.governor]);

  // Đồng bộ eligible holders được xử lý ở backend auto-executor; frontend không gửi giao dịch để tránh yêu cầu xác nhận ví

  const { buyTokens } = useTokenPurchase(dao.contracts, dao.account, setStatus, setIsLoading, async (addr) => {
    await dao.refreshCflrBalance(addr);
    if (dao.contracts.token && dao.contracts.treasury) {
      await loadBalances(dao.contracts.token, dao.contracts.treasury, addr);
      await loadTokenHolders(dao.contracts.token, activeTab);
    }
  });
  // Refund hook cho phép user đổi VCDAO lấy lại 90% CFLR
  const { refund } = useTokenRefund(dao.contracts, dao.account, setStatus, setIsLoading, proposals, async () => {
    // Callback sau khi refund thành công
    if (dao.contracts.token && dao.contracts.treasury && dao.account) {
      await loadBalances(dao.contracts.token, dao.contracts.treasury, dao.account);
      await dao.refreshCflrBalance(dao.account);
      await loadTokenHolders(dao.contracts.token, activeTab);
    }
  }, getCurrentRound);
  const [testWithdrawAmt, setTestWithdrawAmt] = useState('');
  const [showStatus, setShowStatus] = useState(true);
  const statusTimeoutRef = useRef(null);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const hasInitializedRef = useRef(false);
  const { checkProposalPermission } = useProposalPermission(tokenBalance, circulatingSupply, () => setShowPermissionModal(true), tokenHolders, account);

  // Auto-detect contract changes and clear cache
  useEffect(() => {
    const savedTokenAddress = localStorage.getItem('dao_token_address');
    const currentTokenAddress = CONTRACT_ADDRESSES.token;
    
    if (savedTokenAddress && savedTokenAddress !== currentTokenAddress) {
      console.log(' Phát hiện contracts mới, đang clear cache...');
      // Clear all cached data
      localStorage.clear();
      sessionStorage.clear();
      // Reload page để load dữ liệu mới
      window.location.reload();
    } else {
      // Save current address for next check
      localStorage.setItem('dao_token_address', currentTokenAddress);
    }
  }, []);

  // Auto-hide status after 7 seconds (longer welcome experience)
  useEffect(() => {
    if (status) {
      setShowStatus(true);
      if (statusTimeoutRef.current) clearTimeout(statusTimeoutRef.current);
      statusTimeoutRef.current = setTimeout(() => setShowStatus(false), 5000);
    }
    return () => {
      if (statusTimeoutRef.current) clearTimeout(statusTimeoutRef.current);
    };
  }, [status]);

  // Kết nối ví thông qua hook
  const connectWallet = async () => {
    const result = await dao.connectWallet();
    if (result) {
      const { contracts: c, account: acc } = result;
      await loadBalances(c.token, c.treasury, acc);
      await loadProposals(c.governor);
    }
  };

  // Auto-load balances, proposals and circulating supply after auto-connect from hook
  useEffect(() => {
    const run = async () => {
      if (
        !hasInitializedRef.current &&
        dao.account &&
        dao.contracts?.token &&
        dao.contracts?.treasury &&
        dao.contracts?.governor
      ) {
        hasInitializedRef.current = true;
        await loadBalances(dao.contracts.token, dao.contracts.treasury, dao.account);
        await loadProposals(dao.contracts.governor);
        // Load holders once on dashboard to compute circulating supply (no status spam)
        if (!Array.isArray(tokenHolders) || tokenHolders.length === 0) {
          await loadTokenHolders(dao.contracts.token, 'dashboard');
        }
      }
    };
    run();
  }, [dao.account, dao.contracts]);

  // Balances logic moved to useDaoBalances

  // CFLR balance được cập nhật qua dao.refreshCflrBalance

  // Danh sách người sở hữu được quản lý tại hook useTokenHolders

  // Hàm kiểm tra địa chỉ thủ công
  // Bỏ kiểm tra địa chỉ thủ công (đã không dùng)

  // Mua token sử dụng hook useTokenPurchase

  // Lắng nghe tài khoản/mạng đã được hook useDaoNetwork xử lý

  // Load token holders khi chuyển sang tab holders
  useEffect(() => {
    if (activeTab === 'holders' && contracts.token && !hasLoadedHolders.current && (!Array.isArray(tokenHolders) || tokenHolders.length === 0)) {
      console.log('Auto-loading token holders for first time...');
      hasLoadedHolders.current = true;
      loadTokenHolders(contracts.token, 'holders');
    }
  }, [activeTab]);

  // Permission logic now handled by useProposalPermission

  // Proposal logic now handled by useProposals hook

  // format helpers moved to utils/format

  return (
    <div className="min-h-screen relative text-navy">

      {/* Header */}
      <HeaderBar 
        isConnected={isConnected} 
        account={account} 
        cfrlBalance={cfrlBalance} 
        onConnect={connectWallet}
        activeTab={activeTab}
        onTabSelect={(tabId) => {
          // Nếu rời khỏi holders và đang hiện thông báo refresh → ẩn đi
          if (
            activeTab === 'holders' &&
            tabId !== 'holders' &&
            status.startsWith('Đang làm mới danh sách người sở hữu')
          ) {
            setStatus('');
          }
          if (tabId === 'create') {
            if (checkProposalPermission()) setActiveTab(tabId);
          } else {
            setActiveTab(tabId);
          }
        }}
      />

      {/* Main Content */}
      <main className="relative z-10">
        {!isConnected ? (
          <WelcomeSection onConnect={connectWallet} />
        ) : (
          <div className="w-full max-w-7xl mx-auto px-4 py-6">
            {/* Hero Section - Moved to top */}
            {activeTab === 'dashboard' && (
              <div className="mb-6 bg-gradient-to-r from-slate-50 via-blue-50 to-cyan-50 rounded-2xl p-8 md:p-12 border-2 border-slate-200 shadow-xl">
                      <div className="flex flex-col gap-8">
                        {/* Top Content */}
                        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
                          <div className="flex-1">
                            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                              Đầu tư minh bạch<br />với Blockchain
                            </h1>
                            <p className="text-lg md:text-xl text-slate-700 mb-6 max-w-xl">
                              Nền tảng quỹ đầu tư phi tập trung đầu tiên tại Việt Nam sử dụng công nghệ blockchain đảm bảo minh bạch và an toàn tuyệt đối.
                            </p>
                          </div>
                          <div className="flex gap-4">
                            <button
                              onClick={() => setActiveTab('invest')}
                              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-bold hover:from-blue-700 hover:to-cyan-700 hover:-translate-y-0.5 hover:shadow-xl transition-all shadow-lg"
                            >
                              Bắt đầu đầu tư
                            </button>
                            <button
                              onClick={() => setActiveTab('proposals')}
                              className="px-6 py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-lg font-semibold hover:bg-blue-50 hover:-translate-y-0.5 hover:shadow-lg transition-all shadow-md"
                            >
                              Xem đề xuất đàu tư
                            </button>
                          </div>
                        </div>
                        
                        {/* Bottom Stats - Full Width */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                          {/* CFLR Balance Card */}
                          <div className="bg-white/95 backdrop-blur-sm rounded-xl p-4 border border-white/50 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 cursor-pointer">
                            <div className="text-xs text-slate-600 font-semibold mb-1">$ Số Dư CFLR</div>
                            <div className="text-2xl font-bold text-slate-900 mb-1">{parseFloat(cfrlBalance).toFixed(2)}</div>
                            <div className="text-xs text-slate-500">CFLR</div>
                          </div>

                          {/* Voting Rights Card */}
                          <div className="bg-white/95 backdrop-blur-sm rounded-xl p-4 border border-white/50 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 cursor-pointer">
                            <div className="text-xs text-slate-600 font-semibold mb-1">▣ Quyền Biểu Quyết</div>
                            <div className="text-2xl font-bold text-slate-900 mb-1">{formatTokenBalance(tokenBalance)}</div>
                            <div className="text-xs text-slate-500">VCDAO</div>
                          </div>

                          {/* Circulating Supply Card */}
                          <div className="bg-white/95 backdrop-blur-sm rounded-xl p-4 border border-white/50 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 cursor-pointer">
                            <div className="text-xs text-slate-600 font-semibold mb-1">▲ Token Đang Lưu Hành</div>
                            <div className="text-2xl font-bold text-slate-900 mb-1">{formatNumber(circulatingSupply)}</div>
                            <div className="text-xs text-slate-500">VCDAO</div>
                          </div>

                          {/* Active Proposals Card */}
                          <div className="bg-white/95 backdrop-blur-sm rounded-xl p-4 border-2 border-orange-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 cursor-pointer">
                            <div className="text-xs text-slate-600 font-semibold mb-1">■ Đề Xuất Đang Hoạt Động</div>
                            <div className="text-2xl font-bold text-orange-600 mb-1">
                              {proposals.filter(p => !shouldHideProposal(p)).length}
                            </div>
                            <div className="text-xs text-slate-500">
                              {(() => {
                                const totalEligible = tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length;
                                return proposals.filter(p => {
                                  const status = getProposalStatus(p, totalEligible);
                                  return status === 'succeeded' || status === 'executed' || status === 'early-win';
                                }).length;
                              })()} đã đầu tư
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
            )}

            {/* Show DashboardStats for all tabs except dashboard */}
            {activeTab !== 'dashboard' && (
              <div className="mb-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                  {/* CFLR Balance Card */}
                  <div className="bg-white rounded-xl p-4 border-l-4 border-blue-500 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all">
                    <div className="text-xs text-gray-800 font-semibold mb-1">$ Số Dư CFLR</div>
                    <div className="text-2xl font-bold text-slate-900 mb-1">{parseFloat(cfrlBalance).toFixed(2)}</div>
                    <div className="text-xs text-slate-500">CFLR</div>
                  </div>

                  {/* Voting Rights Card */}
                  <div className="bg-white rounded-xl p-4 border-l-4 border-teal-500 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all">
                    <div className="text-xs text-gray-800 font-semibold mb-1">▣ Quyền Biểu Quyết</div>
                    <div className="text-2xl font-bold text-slate-900 mb-1">{formatTokenBalance(tokenBalance)}</div>
                    <div className="text-xs text-slate-500">VCDAO</div>
                  </div>

                  {/* Circulating Supply Card */}
                  <div className="bg-white rounded-xl p-4 border-l-4 border-purple-500 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all">
                    <div className="text-xs text-gray-800 font-semibold mb-1">▲ Token Đang Lưu Hành</div>
                    <div className="text-2xl font-bold text-slate-900 mb-1">{formatNumber(circulatingSupply)}</div>
                    <div className="text-xs text-slate-500">VCDAO</div>
                  </div>

                  {/* Active Proposals Card */}
                  <div className="bg-white rounded-xl p-4 border-l-4 border-orange-500 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all">
                    <div className="text-xs text-gray-800 font-semibold mb-1">■ Đề Xuất Đang Hoạt Động</div>
                    <div className="text-2xl font-bold text-orange-600 mb-1">
                      {proposals.filter(p => !shouldHideProposal(p)).length}
                    </div>
                    <div className="text-xs text-slate-500">
                      {(() => {
                        const totalEligible = Array.isArray(tokenHolders) ? tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length : 0;
                        return proposals.filter(p => {
                          const status = getProposalStatus(p, totalEligible);
                          return status === 'succeeded' || status === 'executed' || status === 'early-win';
                        }).length;
                      })()} đã đầu tư
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation integrated into HeaderBar */}

            {/* Tab Content */}
            <div className="w-full">
              <div className="glass rounded-2xl p-6 md:p-8 border border-white/10 backdrop-blur-xl relative overflow-hidden shadow-lg">
                {/* Content background glow */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5 rounded-2xl"></div>
                <div className="relative z-10">
                {/* Dashboard (Trang Chủ) */}
                {activeTab === 'dashboard' && isConnected && (
                  <>
                    {/* Enhanced Intro / Dashboard Promo - Vertical Layout */}
                    <div className="mt-4 mb-8">
                      <div className="flex flex-col gap-6">
                        {/* Main Content */}
                        <div className="flex flex-col gap-4">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-teal-600 to-teal-800 bg-clip-text text-transparent">VC‑DAO</span>
                            <span className="ml-2 text-lg md:text-2xl text-slate-600 font-semibold">— Quỹ Đầu Tư Phi Tập Trung</span>
                            <span className="ml-2 px-3 py-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-full text-xs font-bold shadow-lg animate-pulse">LIVE</span>
                          </div>
                          <div className="flex flex-wrap gap-4 mb-2">
                            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl shadow border border-blue-200 hover:scale-105 transition-transform">
                              <span className="text-blue-600 text-sm font-semibold">$ Quỹ</span>
                              <span className="font-bold text-lg text-blue-700">{formatNumber(treasuryBalance)} CFLR</span>
                              <span className="text-xs text-blue-500">Quỹ hiện tại</span>
                            </div>
                            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl shadow border border-purple-200 hover:scale-105 transition-transform">
                              <span className="text-purple-600 text-sm font-semibold">◉ Nhà</span>
                              <span className="font-bold text-lg text-purple-700">{tokenHolders.length || 0}</span>
                              <span className="text-xs text-purple-500">Nhà đầu tư</span>
                            </div>
                            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl shadow border border-orange-200 hover:scale-105 transition-transform">
                              <span className="text-orange-600 text-sm font-semibold">■ Đề</span>
                              <span className="font-bold text-lg text-orange-700">{proposals.length}</span>
                              <span className="text-xs text-orange-500">Đề xuất</span>
                            </div>
                          </div>
                          <p className="text-base md:text-lg text-slate-700 max-w-2xl leading-relaxed">
                            <span className="font-semibold text-slate-900">VC‑DAO</span> là nền tảng đầu tư mạo hiểm phi tập trung, nơi mọi quyết định đầu tư đều do cộng đồng biểu quyết. Quỹ minh bạch, tài sản on-chain, hoàn trả 90% giá trị token bất cứ lúc nào. Tham gia để cùng kiến tạo tương lai tài chính số!
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-2">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 flex flex-col gap-2 border-2 border-blue-300 hover:shadow-xl hover:scale-105 transition-all duration-300">
                              <div className="flex items-center gap-2 text-lg font-semibold text-blue-700">■ An toàn & Minh bạch</div>
                              <div className="text-xs text-blue-600">Tất cả giao dịch, biểu quyết và tài sản đều công khai trên blockchain.</div>
                            </div>
                            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 flex flex-col gap-2 border-2 border-green-300 hover:shadow-xl hover:scale-105 transition-all duration-300">
                              <div className="flex items-center gap-2 text-lg font-semibold text-green-700">$ Đầu tư linh hoạt</div>
                              <div className="text-xs text-green-600">Có thể mua, bán, hoàn trả token bất cứ lúc nào, không bị khóa vốn.</div>
                            </div>
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 flex flex-col gap-2 border-2 border-purple-300 hover:shadow-xl hover:scale-105 transition-all duration-300">
                              <div className="flex items-center gap-2 text-lg font-semibold text-purple-700">◉ Cộng đồng quyết định</div>
                              <div className="text-xs text-purple-600">Mỗi nhà đầu tư đều có quyền biểu quyết, tạo đề xuất và nhận lợi nhuận.</div>
                            </div>
                            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 flex flex-col gap-2 border-2 border-orange-300 hover:shadow-xl hover:scale-105 transition-all duration-300">
                              <div className="flex items-center gap-2 text-lg font-semibold text-orange-700">▲ Hoàn trả 90% giá trị</div>
                              <div className="text-xs text-orange-600">Đổi lại token VCDAO lấy 90% giá trị gốc bất cứ lúc nào, bảo vệ quyền lợi tối đa.</div>
                            </div>
                          </div>
                          
                          {/* Image Gallery - Moved to bottom */}
                          <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                            <img src="/images/Blockchain-Cryptocurrency.avif" alt="blockchain illustration 1" className="w-full h-32 object-cover rounded-lg shadow-lg border border-white/5 hover:scale-105 transition-transform duration-300" loading="lazy" />
                            <img src="/images/5bdb9285a310eff36903faa0.jpeg" alt="blockchain illustration 2" className="w-full h-32 object-cover rounded-lg shadow-lg border border-white/5 hover:scale-105 transition-transform duration-300" loading="lazy" />
                            <img src="/images/5703c5742d.jpg" alt="blockchain illustration 3" className="w-full h-32 object-cover rounded-lg shadow-lg border border-white/5 hover:scale-105 transition-transform duration-300" loading="lazy" />
                            <img src="/images/digital-finance-and-banking-service-in-futuristic-background-bank-building-with-online-payment-transaction-secure-money-and-financial-innovation-.jpg" alt="blockchain illustration 4" className="w-full h-32 object-cover rounded-lg shadow-lg border border-white/5 hover:scale-105 transition-transform duration-300" loading="lazy" />
                            <img src="/images/depositphotos_11242528-stock-photo-business-win.jpg" alt="blockchain illustration 5" className="w-full h-32 object-cover rounded-lg shadow-lg border border-white/5 hover:scale-105 transition-transform duration-300" loading="lazy" />
                          </div>
                          
                          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl p-4 border-2 border-cyan-300 hover:shadow-lg hover:bg-white transition-all duration-300">
                              <div className="font-bold text-cyan-800 mb-1">► Quy trình tham gia</div>
                              <ol className="list-decimal ml-4 text-xs text-slate-600 space-y-1">
                                <li>Kết nối ví (MetaMask, WalletConnect...)</li>
                                <li>Mua token VCDAO để có quyền biểu quyết</li>
                                <li>Tạo đề xuất, bỏ phiếu, thực thi quyết định</li>
                                <li>Nhận lợi nhuận hoặc hoàn trả token bất cứ lúc nào</li>
                              </ol>
                            </div>
                            <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl p-4 border-2 border-pink-300 hover:shadow-lg hover:bg-white transition-all duration-300">
                              <div className="font-bold text-pink-800 mb-1">◆ Lợi ích nổi bật</div>
                              <ul className="list-disc ml-4 text-xs text-slate-600 space-y-1">
                                <li>Không ai có thể thao túng dòng tiền/quyết định</li>
                                <li>Minh bạch tài chính, mọi giao dịch đều công khai</li>
                                <li>Quyền lợi nhà đầu tư được bảo vệ tối đa</li>
                                <li>Giao diện hiện đại, dễ sử dụng</li>
                              </ul>
                            </div>
                          </div>
                            <div className="mt-5 flex flex-wrap gap-3 justify-center">
                            <button
                              onClick={() => setActiveTab('invest')}
                              className="group px-6 py-3 btn-accent text-white rounded-xl text-base font-bold hover:shadow-xl hover:scale-110 transition-all duration-300 relative overflow-hidden"
                            >
                              <span className="relative z-10">Mua Token</span>
                              <span className="absolute inset-0 bg-gradient-to-r from-teal-400 to-teal-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></span>
                            </button>

                            <button
                              onClick={() => setActiveTab('proposals')}
                              className="group flex items-center gap-2 px-6 py-3 bg-white border-2 border-teal-500 text-teal-700 rounded-xl text-base font-bold hover:bg-teal-50 hover:shadow-xl hover:scale-110 transition-all duration-300"
                            >
                              <span className="flex-shrink-0 text-lg group-hover:rotate-90 transition-transform duration-300"></span>
                              <span>Xem Đề Xuất</span>
                            </button>

                            <button
                              onClick={() => setActiveTab('winners')}
                              className="group flex items-center gap-2 px-6 py-3 bg-white border-2 border-teal-500 text-teal-700 rounded-xl text-base font-bold hover:bg-teal-50 hover:shadow-xl hover:scale-110 transition-all duration-300"
                            >
                              <span className="flex-shrink-0 text-lg group-hover:rotate-90 transition-transform duration-300"></span>
                              <span>Đã Đầu Tư</span>
                            </button>

                            <button
                              onClick={() => {
                                if (checkProposalPermission()) setActiveTab('create');
                              }}
                              className="group flex items-center gap-2 px-6 py-3 bg-white border-2 border-teal-500 text-teal-700 rounded-xl text-base font-bold hover:bg-teal-50 hover:shadow-xl hover:scale-110 transition-all duration-300"
                            >
                              <span className="flex-shrink-0 text-lg group-hover:rotate-90 transition-transform duration-300"></span>
                              <span>Tạo Đề Xuất</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Camila Russo DAO Movement Highlight (Tab Content) */}
                    <section className="w-full bg-slate-50 rounded-2xl shadow-sm border border-gray-100 px-6 py-8 mb-10 flex flex-col md:flex-row items-center gap-8">
                      <div className="flex-1 flex flex-col justify-center">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3 text-slate-800">Camila Russo – Người thúc đẩy phong trào DAO toàn cầu</h2>
                        <ul className="list-disc pl-6 text-slate-600 space-y-2 mb-4">
                          <li><span className="font-semibold text-slate-800">Tác giả</span> <span className="italic text-slate-600">The Infinite Machine</span> (cuốn sách lớn nhất về Ethereum).</li>
                          <li><span className="font-semibold text-slate-800">Founder</span> của <span className="text-slate-800">The Defiant</span> – kênh truyền thông Web3 lớn.</li>
                          <li>Là người truyền bá tư tưởng <span className="text-slate-700 font-semibold">DAO</span>, <span className="text-slate-700 font-semibold">DeFi</span>, cộng đồng <span className="text-slate-700 font-semibold">on-chain</span> → thúc đẩy sự ra đời của hàng chục DAO đầu tư.</li>
                        </ul>
                        <div className="mt-2 text-slate-500 text-sm">Camila Russo là một trong những nhân vật có ảnh hưởng lớn nhất trong hệ sinh thái Ethereum và phong trào DAO toàn cầu.</div>
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        <img
                          src="/images/camile_less_gb76t2e.jpg"
                          alt="Camila Russo – The Infinite Machine"
                          className="w-48 h-48 md:w-64 md:h-64 object-cover rounded-2xl shadow-sm border-2 border-gray-100 bg-white"
                          loading="lazy"
                        />
                      </div>
                    </section>

                    {/* Cooper Turley DAO Builder Highlight */}
                    <section className="w-full bg-slate-50 rounded-2xl shadow-sm border border-gray-100 px-6 py-8 mb-10 flex flex-col md:flex-row items-center gap-8">
                      <div className="flex-1 flex flex-col justify-center">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3 text-slate-800">Cooper Turley (Cooper "Coop") – Người sáng lập nhiều DAO nổi tiếng</h2>
                        <ul className="list-disc pl-6 text-slate-600 space-y-2 mb-4">
                          <li>Cooper là một trong những người có công lớn trong việc phát triển DAO:</li>
                          <li><span className="font-semibold text-slate-800">Đồng sáng lập</span> <span className="text-slate-600">Friends With Benefits DAO (FWB)</span></li>
                          <li><span className="font-semibold text-slate-800">Cố vấn</span> cho PleasrDAO, Seed Club, Audius, Uniswap Fund</li>
                          <li>Giúp DAO gọi vốn & vận hành minh bạch</li>
                        </ul>
                        <div className="mt-2 text-slate-500 text-sm">Cooper "Coop" là gương mặt trẻ tiêu biểu thúc đẩy làn sóng DAO hiện đại, kết nối cộng đồng sáng tạo Web3 toàn cầu.</div>
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        <img
                          src="/images/ea8b233d-3cf6-4118-98c5-88c34c27e376_937x953.jpg"
                          alt="Cooper Turley – Friends With Benefits DAO"
                          className="w-48 h-48 md:w-64 md:h-64 object-cover rounded-2xl shadow-sm border-2 border-gray-100 bg-white"
                          loading="lazy"
                        />
                      </div>
                    </section>

                    {/* The LAO (OpenLaw) DAO Highlight */}
                    <section className="w-full bg-slate-50 rounded-2xl shadow-sm border border-gray-100 px-6 py-8 mb-10 flex flex-col md:flex-row items-center gap-8">
                      <div className="flex-1 flex flex-col justify-center">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3 text-slate-800">Vitalik Buterin – Người thúc đẩy mô hình DAO toàn ngành</h2>
                        <ul className="list-disc pl-6 text-slate-600 space-y-2 mb-4">
                          <li>Vitalik không trực tiếp lập VCDAO, nhưng:</li>
                          <li>Đề xuất triết lý quản trị DAO</li>
                          <li>Tham gia cố vấn cho nhiều nhóm DAO</li>
                          <li>Ảnh hưởng mạnh đến tư duy phân quyền, bỏ phiếu, quỹ cộng đồng</li>
                        </ul>
                        <div className="mt-2 text-slate-500 text-sm">DAO tồn tại hôm nay nhờ triết lý của Vitalik.</div>
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        <img
                          src="/images/anh-mo-ta.png"
                          alt="Vitalik Buterin – Ethereum & DAO Philosophy"
                          className="w-48 h-48 md:w-64 md:h-64 object-cover rounded-2xl shadow-sm border-2 border-gray-100 bg-white"
                          loading="lazy"
                        />
                      </div>
                    </section>
                  </>
              )}

              {/* Buy Tokens Tab - ĐÃ ĐỔI SANG CFLR */}
              {activeTab === 'invest' && (() => {
                // Use centralized round check instead of manual proposal iteration
                const canTrade = canTradeTokens();
                const currentRound = getCurrentRound();
                
                return (
                  <InvestSection
                    buyTokens={buyTokens}
                    isLoading={isLoading}
                    cfrlBalance={cfrlBalance}
                    account={account}
                    tokenBalance={tokenBalance}
                    hasActiveInvestmentRound={!canTrade}
                    currentRound={currentRound}
                  />
                );
              })()}

              {/* Refund Tab */}
              {activeTab === 'refund' && (() => {
                // Use centralized round check
                const canTrade = canTradeTokens();
                const currentRound = getCurrentRound();

                return (
                  <RefundSection
                    refund={refund}
                    isLoading={isLoading}
                    tokenBalance={tokenBalance}
                    hasActiveProposals={!canTrade}
                    currentRound={currentRound}
                  />
                );
              })()}


              {/* Các tabs khác giữ nguyên */}
              {/* Proposals Tab */}
              {activeTab === 'proposals' && (() => {
                if (proposals.length === 0 && contracts.governor) {
                  loadProposals(contracts.governor);
                }

                const totalEligible = Array.isArray(tokenHolders) ? tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length : 0;
                const currentRound = getCurrentRound();

                // Nếu không có vòng hiện tại hoặc vòng đã kết thúc/đã có early winner: ẩn hết
                const shouldHideAll = !currentRound || currentRound.isFinished || (currentRound.earlyWinner != null);

                const displayProposals = shouldHideAll
                  ? []
                  : (currentRound.proposals || []).map(rp => proposals.find(pp => pp.id === rp.id)).filter(Boolean);

                return (
                  <ProposalList
                    proposals={displayProposals}
                    getProposalStatus={(p) => getProposalStatus(p, totalEligible)}
                    voteOnProposal={voteOnProposal}
                    isLoading={isLoading}
                    onCreateClick={() => {
                      if (checkProposalPermission()) setActiveTab('create');
                    }}
                    circulatingSupply={totalEligible}
                    totalHolders={totalEligible}
                    hasUserVoted={(proposalId) => {
                      return votedProposals.has(proposalId);
                    }}
                    canUserVote={canUserVote}
                    getUserOwnership={getUserOwnership}
                    getVotingEligibility={getVotingEligibility}
                    getCurrentRound={getCurrentRound}
                    shouldHideProposal={shouldHideProposal}
                    refreshTrigger={refreshTrigger}
                    getVoterCount={getVoterCount}
                    onEndRound={endCurrentRound}
                    governorOwner={governorOwner}
                    connectedAccount={account}
                  />
                );
              })()}

              {/* Winners Tab */}
              {activeTab === 'winners' && (() => {
                const totalEligible = Array.isArray(tokenHolders) ? tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length : 0;
                return (
                  <WinningProposals
                    proposals={proposals}
                    getProposalStatus={(p) => getProposalStatus(p, totalEligible)}
                    isLoading={isLoading}
                    circulatingSupply={totalEligible}
                    getVoterCount={getVoterCount}
                    totalHolders={totalEligible}
                  />
                );
              })()}

              {/* Create Proposal Tab */}
              {activeTab === 'create' && (() => {
                // Tính limit riêng cho từng user với logic mới (đồng bộ với logic hiển thị)
                const getUserProposalLimit = () => {
                  if (!account) return { count: 0, oldestProposal: null, canCreate: true };
                  
                  // KIỂM TRA ĐỢT HIỆN TẠI TRƯỚC
                  const currentRound = getCurrentRound();
                  
                  // Nếu đợt hiện tại đã kết thúc (có early-win hoặc hết 7 ngày), KHÔNG CHO TẠO
                  if (currentRound && currentRound.isFinished) {
                    return { 
                      count: 3, // Show as maxed out
                      oldestProposal: null, 
                      canCreate: false,
                      resetReason: 'round_finished',
                      lastWinningProposal: currentRound.earlyWinner,
                      currentRoundFinished: true
                    };
                  }
                  
                  const userProposals = proposals.filter(p => 
                    p.proposer.toLowerCase() === account.toLowerCase()
                  ).sort((a, b) => b.voteStart - a.voteStart); // Sort by newest first
                  
                  if (userProposals.length === 0) {
                    return { count: 0, oldestProposal: null, canCreate: true };
                  }
                  
                  // ĐỒNG BỘ với logic hiển thị - dùng cùng cách tính đợt mới
                  const allWinningProposals = proposals.filter(p => {
                    const status = getProposalStatus(p, (Array.isArray(tokenHolders) ? tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length : 0));
                    return status === 'succeeded' || status === 'executed' || status === 'early-win';
                  }).sort((a, b) => b.voteStart - a.voteStart);

                  const latestWinAny = allWinningProposals[0];
                  const newRoundStartTime = latestWinAny ? new Date(latestWinAny.voteStart.getTime() + 1000) : new Date(0);
                  
                  // Đếm user proposals trong đợt mới
                  const newRoundUserProposals = userProposals.filter(p => p.voteStart >= newRoundStartTime);
                  
                  // Tìm user winning proposal để xác định reset reason
                  const userWinningProposal = userProposals.find(p => {
                    const status = getProposalStatus(p, circulatingSupply);
                    return status === 'succeeded' || status === 'executed' || status === 'early-win';
                  });
                  
                  const resetReason = userWinningProposal ? 'winning' : 'time';
                  const oldestInNewRound = newRoundUserProposals.sort((a, b) => a.voteStart - b.voteStart)[0];
                  
                  return {
                    count: newRoundUserProposals.length,
                    oldestProposal: oldestInNewRound,
                    canCreate: newRoundUserProposals.length < 3,
                    resetReason,
                    lastWinningProposal: userWinningProposal
                  };
                };
                
                const limitInfo = getUserProposalLimit();
                
                return (
                  <CreateProposalForm
                    newProposal={newProposal}
                    setNewProposal={setNewProposal}
                    isLoading={isLoading}
                    userProposalCount={limitInfo.count}
                    maxProposals={3}
                    treasuryBalance={treasuryBalance}
                    oldestProposalDate={limitInfo.oldestProposal?.voteStart || null}
                    canCreate={limitInfo.canCreate}
                    resetReason={limitInfo.resetReason}
                    lastWinningProposal={limitInfo.lastWinningProposal}
                    onSubmit={async (proposalData) => {
                      if (checkProposalPermission()) {
                        const success = await createProposal(proposalData, () => {
                          // Reset form sau khi tạo proposal thành công
                          setNewProposal({
                            title: '',
                            description: '',
                            recipient: '',
                            amount: ''
                          });
                        }, proposalData.skipReload);
                        return success;
                      }
                      return false;
                    }}
                    onBatchComplete={async () => {
                      // Reload proposals sau khi tạo xong batch
                      await reloadProposals();
                    }}
                  />
                );
              })()}

              {/* Token Holders Tab */}
              {activeTab === 'holders' && (
                <HoldersSection
                  tokenHolders={tokenHolders}
                  totalSupply={totalSupply}
                  circulatingSupply={circulatingSupply}
                  isLoading={isLoadingHolders}
                  onRefresh={() => {
                    hasLoadedHolders.current = false;
                    if (contracts.token) loadTokenHolders(contracts.token, 'holders');
                  }}
                />
              )}
              </div>
            </div>
            </div>
          </div>
        )}

        {/* Status Toast */}
        <StatusToast status={status} show={showStatus} onClose={() => setShowStatus(false)} />
      </main>

      {/* Permission Modal */}
      <PermissionModal
        isOpen={showPermissionModal}
        onClose={() => setShowPermissionModal(false)}
        tokenBalance={tokenBalance}
        circulatingSupply={circulatingSupply}
        formatNumber={formatNumber}
        tokenHolders={tokenHolders}
        account={account}
      />

      {/* Footer */}
      <FooterBar />
    </div>
  );
}
