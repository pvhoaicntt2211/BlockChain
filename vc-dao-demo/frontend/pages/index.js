import { useState, useEffect, useRef, useCallback } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES, GOVERNOR_ABI, READONLY_PROVIDER_URL } from '../src/config/daoContracts';
import StatusToast from '../components/StatusToast';
import PermissionModal from '../components/PermissionModal';
// Removed unused CONTRACT_ADDRESSES and ABIs from page-level
import { formatNumber } from '../utils/format';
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
import NavigationTabs from '../components/NavigationTabs';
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
    <div className="min-h-screen relative text-white">
      {/* Blurred background image */}
      <div className="fixed inset-0 -z-10">
        <img
          src="/images/Blockchain-Cryptocurrency.avif"
          alt="background"
          className="w-full h-full object-cover blur-sm scale-105"
          style={{position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: -1}}
          draggable="false"
        />
        {/* Overlay for darken effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 via-gray-900/80 to-slate-800/90"></div>
      </div>

      {/* Header */}
      <HeaderBar isConnected={isConnected} account={account} cfrlBalance={cfrlBalance} onConnect={connectWallet} />

      {/* Main Content */}
      <main className="relative z-10 container mx-auto px-4 py-6">
        {/* Hero Section for homepage engagement */}
        {!isConnected ? (
          <>
            {/* Professional Hero Banner */}
            <section className="w-full flex flex-col md:flex-row items-center justify-between gap-8 py-10 px-4 md:px-10 bg-gradient-to-br from-blue-900/60 via-purple-900/40 to-slate-900/60 rounded-3xl shadow-2xl border border-white/10 mb-10">
              <div className="flex-1 flex flex-col items-start justify-center">
                <h1 className="text-4xl md:text-5xl font-extrabold mb-4 bg-gradient-to-r from-red-500 via-red-500 to-red-400 bg-clip-text text-transparent drop-shadow-lg">
                  Chào mừng đến với VCDAO
                </h1>
                <p className="text-lg md:text-xl text-gray-200 mb-6 max-w-xl">
                  Nền tảng DAO đầu tư mạo hiểm phi tập trung hàng đầu, nơi bạn có thể <span className="font-semibold text-red-500">mua token</span>, <span className="font-semibold text-white">tạo đề xuất</span>, <span className="font-semibold text-red-500">bỏ phiếu</span> và <span className="font-semibold text-white">nhận hoàn trả</span> một cách minh bạch, an toàn và công bằng.
                </p>
                <ul className="mb-6 space-y-2 text-base text-gray-100">
                  <li className="flex items-center gap-2"><span className="text-red-500 text-xl">★</span> Đầu tư minh bạch, quản trị cộng đồng</li>
                  <li className="flex items-center gap-2"><span className="text-white text-xl">★</span> Quy trình bỏ phiếu công khai, công bằng</li>
                  <li className="flex items-center gap-2"><span className="text-red-500 text-xl">★</span> Hoàn trả token nhanh chóng, bảo vệ nhà đầu tư</li>
                  <li className="flex items-center gap-2"><span className="text-white text-xl">★</span> Giao diện hiện đại, dễ sử dụng</li>
                </ul>
                <button
                  onClick={connectWallet}
                  className="mt-2 px-8 py-3 bg-gradient-to-r from-red-500 via-red-500 to-red-500 text-white font-bold rounded-xl shadow-lg hover:scale-105 transition-all text-lg"
                >
                  Kết nối ví & Khám phá ngay
                </button>
              </div>
   
            </section>
            {/* End Hero Banner */}
            {/* VCDAO Introduction Section */}
            <section className="w-full bg-gradient-to-br from-slate-900/80 via-blue-900/40 to-purple-900/60 rounded-2xl shadow-xl border border-white/10 px-6 py-8 mb-10 flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1">
                <h2 className="text-3xl md:text-4xl font-bold mb-4 text-blue-300">VCDAO là gì?</h2>
                <p className="text-lg text-gray-200 mb-4">
                  <span className="font-semibold text-red-500">VCDAO</span> (Venture Capital Decentralized Autonomous Organization) là quỹ đầu tư mạo hiểm phi tập trung đầu tiên tại Việt Nam, ứng dụng công nghệ blockchain để minh bạch hóa toàn bộ quy trình đầu tư, quản trị và chia sẻ lợi nhuận.
                </p>
                <ul className="list-disc pl-6 text-gray-100 space-y-2 mb-4">
                  <li>Mọi quyết định đầu tư đều được cộng đồng biểu quyết công khai, không phụ thuộc vào cá nhân hay tổ chức nào.</li>
                  <li>Nhà đầu tư sở hữu token VCDAO có quyền đề xuất, bỏ phiếu và nhận lợi nhuận từ các dự án tiềm năng.</li>
                  <li>Quỹ hoạt động hoàn toàn tự động, minh bạch, không ai có thể thao túng dòng tiền hay kết quả biểu quyết.</li>
                  <li>Cam kết hoàn trả 90% giá trị token bất cứ lúc nào, bảo vệ tối đa quyền lợi nhà đầu tư.</li>
                </ul>
                <div className="mt-4 flex flex-wrap gap-3">
                  <span className="inline-block bg-red-900/60 text-red-400 px-4 py-2 rounded-full text-sm font-semibold">#DAO</span>
                  <span className="inline-block bg-red-900/60 text-white px-4 py-2 rounded-full text-sm font-semibold">#VentureCapital</span>
                  <span className="inline-block bg-red-900/60 text-red-300 px-4 py-2 rounded-full text-sm font-semibold">#DeFi</span>
                  <span className="inline-block bg-red-900/60 text-white px-4 py-2 rounded-full text-sm font-semibold">#Blockchain</span>
                </div>
              </div>
              <div className="flex-1 flex items-center justify-center">
                <img
                  src="/images/Blockchain-Cryptocurrency.avif"
                  alt="VCDAO Decentralized Fund"
                  className="w-full max-w-xs md:max-w-md rounded-2xl shadow-lg border border-white/10 bg-white/5"
                />
              </div>
            </section>
            <WelcomeSection onConnect={connectWallet} />
            {/* Quick Info Highlights */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 mb-10">
              <div className="bg-gradient-to-br from-black/90 via-[#111217]/80 to-black/90 rounded-xl p-6 shadow-lg border border-red-500/20">
                <div className="text-3xl mb-2 text-red-500 font-bold">0% Phí Giao Dịch</div>
                <div className="text-white">Mua bán, hoàn trả token không mất phí, tối ưu lợi nhuận cho nhà đầu tư.</div>
              </div>
              <div className="bg-gradient-to-br from-black/90 via-[#111217]/80 to-black/90 rounded-xl p-6 shadow-lg border border-red-500/20">
                <div className="text-3xl mb-2 text-red-500 font-bold">90% Hoàn Trả</div>
                <div className="text-white">Đổi lại token VCDAO lấy 90% giá trị gốc bất cứ lúc nào, bảo vệ quyền lợi tối đa.</div>
              </div>
              <div className="bg-gradient-to-br from-black/90 via-[#111217]/80 to-black/90 rounded-xl p-6 shadow-lg border border-red-500/20">
                <div className="text-3xl mb-2 text-red-500 font-bold">Quản Trị Phi Tập Trung</div>
                <div className="text-white">Mọi quyết định đều do cộng đồng biểu quyết, không ai có thể thao túng hệ thống.</div>
              </div>
            </section>
          </>
        ) : (
          <>
            {/* Stats Overview */}
            <DashboardStats
              cfrlBalance={cfrlBalance}
              tokenBalance={tokenBalance}
              circulatingSupply={circulatingSupply}
              totalSupply={totalSupply}
              proposals={proposals}
              getProposalStatus={getProposalStatus}
              shouldHideProposal={shouldHideProposal}
              tokenHolders={tokenHolders}
            />

            {/* Navigation Tabs */}
            <div className="flex justify-between items-center mb-6">
              <NavigationTabs
                activeTab={activeTab}
                onSelect={(tabId) => {
                  // Nếu rời khỏi holders và đang hiện thông báo refresh -> ẩn đi
                  if (
                    activeTab === 'holders' &&
                    tabId !== 'holders' &&
                    status.startsWith('🔄 Đang làm mới danh sách người sở hữu')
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
            </div>

            {/* Tab Content */}
            <div className="glass rounded-2xl p-6 border border-white/10 backdrop-blur-xl relative overflow-hidden">
              {/* Content background glow */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5 rounded-2xl"></div>
              <div className="relative z-10">
                {/* Dashboard (Trang Chủ) */}
                {activeTab === 'dashboard' && isConnected && (
                  <>
                    {/* Enhanced Intro / Dashboard Promo - Bổ sung nhiều thông tin, giữ nguyên ảnh */}
                    <div className="mt-4 mb-4">
                      <div className="md:flex md:items-start md:justify-between gap-10">
                        {/* Illustration (hidden on small screens) */}
                        <div className="hidden md:block md:mr-8 flex-shrink-0">
                          <div className="flex flex-col gap-3">
                            <img src="/images/Blockchain-Cryptocurrency.avif" alt="blockchain illustration 1" className="w-48 h-32 object-cover rounded-lg shadow-lg border border-white/5" loading="lazy" />
                            <img src="/images/5bdb9285a310eff36903faa0.jpeg" alt="blockchain illustration 2" className="w-48 h-32 object-cover rounded-lg shadow-lg border border-white/5" loading="lazy" />
                            <img src="/images/5703c5742d.jpg" alt="blockchain illustration 3" className="w-48 h-32 object-cover rounded-lg shadow-lg border border-white/5" loading="lazy" />
                            <img src="/images/digital-finance-and-banking-service-in-futuristic-background-bank-building-with-online-payment-transaction-secure-money-and-financial-innovation-.jpg" alt="blockchain illustration 4" className="w-48 h-32 object-cover rounded-lg shadow-lg border border-white/5" loading="lazy" />
                            <img src="/images/depositphotos_11242528-stock-photo-business-win.jpg" alt="blockchain illustration 5" className="w-48 h-32 object-cover rounded-lg shadow-lg border border-white/5" loading="lazy" />
                          </div>
                        </div>

                        <div className="flex-1 flex flex-col gap-4">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-4xl md:text-5xl font-extrabold text-red-500">VC‑DAO</span>
                            <span className="ml-2 text-lg md:text-2xl text-white/80 font-semibold">— Quỹ Đầu Tư Phi Tập Trung</span>
                            <span className="ml-2 px-3 py-1 bg-green-600/20 text-green-300 rounded-full text-xs font-bold">LIVE</span>
                          </div>
                          <div className="flex flex-wrap gap-4 mb-2">
                            <div className="flex items-center gap-2 px-4 py-2 bg-blue-900/40 rounded-xl shadow border border-blue-400/20">
                              <span className="text-blue-300 text-xl">💰</span>
                              <span className="font-bold text-lg text-blue-200">{formatNumber(treasuryBalance)} CFLR</span>
                              <span className="text-xs text-blue-100">Quỹ hiện tại</span>
                            </div>
                            <div className="flex items-center gap-2 px-4 py-2 bg-pink-900/40 rounded-xl shadow border border-pink-400/20">
                              <span className="text-red-500 text-xl">👥</span>
                              <span className="font-bold text-lg text-pink-200">{tokenHolders.length || 0}</span>
                              <span className="text-xs text-pink-100">Nhà đầu tư</span>
                            </div>
                            <div className="flex items-center gap-2 px-4 py-2 bg-purple-900/40 rounded-xl shadow border border-purple-400/20">
                              <span className="text-purple-300 text-xl">🗳️</span>
                              <span className="font-bold text-lg text-purple-200">{proposals.length}</span>
                              <span className="text-xs text-purple-100">Đề xuất</span>
                            </div>
                          </div>
                          <p className="text-base md:text-lg text-gray-200 max-w-2xl leading-relaxed">
                            <span className="font-semibold text-red-500">VC‑DAO</span> là nền tảng đầu tư mạo hiểm phi tập trung, nơi mọi quyết định đầu tư đều do cộng đồng biểu quyết. Quỹ minh bạch, tài sản on-chain, hoàn trả 90% giá trị token bất cứ lúc nào. Tham gia để cùng kiến tạo tương lai tài chính số!
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                            <div className="bg-white/5 rounded-xl p-4 flex flex-col gap-2 border border-white/10">
                              <div className="flex items-center gap-2 text-lg font-semibold text-red-500"><span>🔒</span> An toàn & Minh bạch</div>
                              <div className="text-xs text-gray-200">Tất cả giao dịch, biểu quyết và tài sản đều công khai trên blockchain.</div>
                            </div>
                            <div className="bg-white/5 rounded-xl p-4 flex flex-col gap-2 border border-white/10">
                              <div className="flex items-center gap-2 text-lg font-semibold text-red-500"><span>⚡</span> Đầu tư linh hoạt</div>
                              <div className="text-xs text-gray-200">Có thể mua, bán, hoàn trả token bất cứ lúc nào, không bị khóa vốn.</div>
                            </div>
                            <div className="bg-white/5 rounded-xl p-4 flex flex-col gap-2 border border-white/10">
                              <div className="flex items-center gap-2 text-lg font-semibold text-red-500"><span>🤝</span> Cộng đồng quyết định</div>
                              <div className="text-xs text-gray-200">Mỗi nhà đầu tư đều có quyền biểu quyết, tạo đề xuất và nhận lợi nhuận.</div>
                            </div>
                            <div className="bg-white/5 rounded-xl p-4 flex flex-col gap-2 border border-white/10">
                              <div className="flex items-center gap-2 text-lg font-semibold text-red-500"><span>💸</span> Hoàn trả 90% giá trị</div>
                              <div className="text-xs text-gray-200">Đổi lại token VCDAO lấy 90% giá trị gốc bất cứ lúc nào, bảo vệ quyền lợi tối đa.</div>
                            </div>
                          </div>
                          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-gradient-to-r from-blue-800/40 to-blue-900/20 rounded-xl p-4 border border-blue-400/10">
                              <div className="font-bold text-blue-300 mb-1">Quy trình tham gia</div>
                              <ol className="list-decimal ml-4 text-xs text-gray-200 space-y-1">
                                <li>Kết nối ví (MetaMask, WalletConnect...)</li>
                                <li>Mua token VCDAO để có quyền biểu quyết</li>
                                <li>Tạo đề xuất, bỏ phiếu, thực thi quyết định</li>
                                <li>Nhận lợi nhuận hoặc hoàn trả token bất cứ lúc nào</li>
                              </ol>
                            </div>
                            <div className="bg-gradient-to-r from-pink-800/40 to-purple-900/20 rounded-xl p-4 border border-pink-400/10">
                              <div className="font-bold text-red-500 mb-1">Lợi ích nổi bật</div>
                              <ul className="list-disc ml-4 text-xs text-gray-200 space-y-1">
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
                              className="flex items-center gap-2 px-5 py-2 bg-transparent border border-red-500 text-white rounded-xl text-base font-bold hover:bg-red-500/10 hover:scale-105 transition shadow-none"
                            >
                              <span className="flex-shrink-0 text-lg">💸</span>
                              Mua Token
                            </button>

                            <button
                              onClick={() => setActiveTab('proposals')}
                              className="flex items-center gap-2 px-5 py-2 bg-transparent border border-red-500 text-white rounded-xl text-base font-bold hover:bg-red-500/10 hover:scale-105 transition shadow-none"
                            >
                              <span className="flex-shrink-0 text-lg">📝</span>
                              Xem Đề Xuất
                            </button>

                            <button
                              onClick={() => setActiveTab('winners')}
                              className="flex items-center gap-2 px-5 py-2 bg-transparent border border-red-500 text-white rounded-xl text-base font-bold hover:bg-red-500/10 hover:scale-105 transition shadow-none"
                            >
                              <span className="flex-shrink-0 text-lg">🏆</span>
                              Đã Thắng
                            </button>

                            <button
                              onClick={() => {
                                if (checkProposalPermission()) setActiveTab('create');
                              }}
                              className="flex items-center gap-2 px-5 py-2 bg-transparent border border-red-500 text-white rounded-xl text-base font-bold hover:bg-red-500/10 hover:scale-105 transition shadow-none"
                            >
                              <span className="flex-shrink-0 text-lg">➕</span>
                              Tạo Đề Xuất
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Camila Russo DAO Movement Highlight (Tab Content) */}
                    <section className="w-full bg-gradient-to-br from-red-900/70 via-black/80 to-gray-900/80 rounded-2xl shadow-xl border border-red-500/30 px-6 py-8 mb-10 flex flex-col md:flex-row items-center gap-8">
                      <div className="flex-1 flex flex-col justify-center">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">Camila Russo – Người thúc đẩy phong trào DAO toàn cầu</h2>
                        <ul className="list-disc pl-6 text-gray-100 space-y-2 mb-4">
                          <li><span className="font-semibold text-white">Tác giả</span> <span className="italic text-yellow-300">The Infinite Machine</span> (cuốn sách lớn nhất về Ethereum).</li>
                          <li><span className="font-semibold text-white">Founder</span> của <span className="text-white">The Defiant</span> – kênh truyền thông Web3 lớn.</li>
                          <li>Là người truyền bá tư tưởng <span className="text-red-400 font-semibold">DAO</span>, <span className="text-red-400 font-semibold">DeFi</span>, cộng đồng <span className="text-red-400 font-semibold">on-chain</span> → thúc đẩy sự ra đời của hàng chục DAO đầu tư.</li>
                        </ul>
                        <div className="mt-2 text-gray-400 text-sm">Camila Russo là một trong những nhân vật có ảnh hưởng lớn nhất trong hệ sinh thái Ethereum và phong trào DAO toàn cầu.</div>
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        <img
                          src="/images/camile_less_gb76t2e.jpg"
                          alt="Camila Russo – The Infinite Machine"
                          className="w-48 h-48 md:w-64 md:h-64 object-cover rounded-2xl shadow-lg border-2 border-red-500/40 bg-white/10"
                          loading="lazy"
                        />
                      </div>
                    </section>

                    {/* Cooper Turley DAO Builder Highlight */}
                    <section className="w-full bg-gradient-to-br from-pink-900/70 via-black/80 to-gray-900/80 rounded-2xl shadow-xl border border-pink-500/30 px-6 py-8 mb-10 flex flex-col md:flex-row items-center gap-8">
                      <div className="flex-1 flex flex-col justify-center">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">Cooper Turley (Cooper “Coop”) – Người sáng lập nhiều DAO nổi tiếng</h2>
                        <ul className="list-disc pl-6 text-gray-100 space-y-2 mb-4">
                          <li>Cooper là một trong những người có công lớn trong việc phát triển DAO:</li>
                          <li><span className="font-semibold text-white">Đồng sáng lập</span> <span className="text-yellow-300">Friends With Benefits DAO (FWB)</span></li>
                          <li><span className="font-semibold text-white">Cố vấn</span> cho <span className="text-red-400">PleasrDAO</span>, <span className="text-red-400">Seed Club</span>, <span className="text-red-400">Audius</span>, <span className="text-red-400">Uniswap Fund</span></li>
                          <li>Giúp DAO gọi vốn & vận hành minh bạch</li>
                        </ul>
                        <div className="mt-2 text-gray-400 text-sm">Cooper “Coop” là gương mặt trẻ tiêu biểu thúc đẩy làn sóng DAO hiện đại, kết nối cộng đồng sáng tạo Web3 toàn cầu.</div>
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        <img
                          src="/images/ea8b233d-3cf6-4118-98c5-88c34c27e376_937x953.jpg"
                          alt="Cooper Turley – Friends With Benefits DAO"
                          className="w-48 h-48 md:w-64 md:h-64 object-cover rounded-2xl shadow-lg border-2 border-pink-500/40 bg-white/10"
                          loading="lazy"
                        />
                      </div>
                    </section>

                    {/* The LAO (OpenLaw) DAO Highlight */}
                    <section className="w-full bg-gradient-to-br from-yellow-900/70 via-black/80 to-gray-900/80 rounded-2xl shadow-xl border border-yellow-500/30 px-6 py-8 mb-10 flex flex-col md:flex-row items-center gap-8">
                      <div className="flex-1 flex flex-col justify-center">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3 text-white">Vitalik Buterin – Người thúc đẩy mô hình DAO toàn ngành</h2>
                        <ul className="list-disc pl-6 text-gray-100 space-y-2 mb-4">
                          <li>Vitalik không trực tiếp lập VCDAO, nhưng:</li>
                          <li>Đề xuất triết lý quản trị DAO</li>
                          <li>Tham gia cố vấn cho nhiều nhóm DAO</li>
                          <li>Ảnh hưởng mạnh đến tư duy phân quyền, bỏ phiếu, quỹ cộng đồng</li>
                        </ul>
                        <div className="mt-2 text-gray-400 text-sm">DAO tồn tại hôm nay nhờ triết lý của Vitalik.</div>
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        <img
                          src="/images/anh-mo-ta.png"
                          alt="Vitalik Buterin – Ethereum & DAO Philosophy"
                          className="w-48 h-48 md:w-64 md:h-64 object-cover rounded-2xl shadow-lg border-2 border-yellow-500/40 bg-white/10"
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
              {activeTab === 'winners' && (
                <WinningProposals
                  proposals={proposals}
                  getProposalStatus={(p) => getProposalStatus(p, (Array.isArray(tokenHolders) ? tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length : 0))}
                  isLoading={isLoading}
                  circulatingSupply={(Array.isArray(tokenHolders) ? tokenHolders.filter(h => parseFloat(h.percentage || '0') >= 1).length : 0)}
                  getVoterCount={getVoterCount}
                />
              )}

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
          </>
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
