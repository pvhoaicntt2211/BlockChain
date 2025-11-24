import React, { useState, useEffect } from 'react';
import { formatAddress } from '../utils/format';

export default function ProposalList({
  proposals = [],
  getProposalStatus,
  voteOnProposal,
  isLoading = false,
  onCreateClick,
  circulatingSupply = 0,
  totalHolders = 0,
  hasUserVoted = () => false,
  canUserVote = () => true,
  getUserOwnership = () => Promise.resolve({ percentage: 0, meetsMinimum: false }),
  getVotingEligibility = () => Promise.resolve({ canVote: false, reason: 'unknown' }),
  getCurrentRound = () => null,
  shouldHideProposal = () => false,
  refreshTrigger = 0,
  getVoterCount = () => 0,
  // new props for end-round control
  onEndRound = null,
  governorOwner = null,
  connectedAccount = null,
}) {
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [userOwnership, setUserOwnership] = useState({ percentage: 0, meetsMinimum: false });
  const [votingEligibility, setVotingEligibility] = useState({});
  const [currentRound, setCurrentRound] = useState(null);

  // Update time every second for real-time countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Load user ownership information
  useEffect(() => {
    const loadOwnership = async () => {
      try {
        const ownership = await getUserOwnership();
        setUserOwnership(ownership);
      } catch (error) {
        console.error('Error loading ownership:', error);
      }
    };

    loadOwnership();
  }, [getUserOwnership]);

  // Load voting eligibility for proposals with rate limiting
  useEffect(() => {
    const loadEligibility = async () => {
      const eligibilityMap = {};
      for (let i = 0; i < proposals.length; i++) {
        const proposal = proposals[i];
        try {
          const eligibility = await getVotingEligibility(proposal.id);
          eligibilityMap[proposal.id] = eligibility;
          // Add small delay between calls to avoid rate limiting
          if (i < proposals.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        } catch (error) {
          console.error(`Error loading eligibility for proposal ${proposal.id}:`, error);
          eligibilityMap[proposal.id] = { canVote: false, reason: 'error' };
        }
      }
      setVotingEligibility(eligibilityMap);
    };

    if (proposals.length > 0) {
      loadEligibility();
    }
  }, [proposals, getVotingEligibility, refreshTrigger]);

  // Load current investment round info
  useEffect(() => {
    const loadCurrentRound = () => {
      const round = getCurrentRound();
      setCurrentRound(round);
    };

    loadCurrentRound();
    
    // Update round info every 5 seconds
    const interval = setInterval(loadCurrentRound, 5000);
    return () => clearInterval(interval);
  }, [getCurrentRound, proposals, refreshTrigger]);

  const handleVote = async () => {
    if (selectedProposal !== null) {
      try {
        await voteOnProposal(selectedProposal, true, circulatingSupply); // Luôn vote đồng ý với tổng số holders
        // Reset selection after voting
        setSelectedProposal(null);
      } catch (error) {
        console.error('Vote error:', error);
        // Keep selection so user can try again
      }
    }
  };
  
  const handleNuclearClear = () => {
    if (confirm('XÓA TOÀN BỘ CACHE?\n\nĐiều này sẽ:\n- Xóa tất cả proposals cũ\n- Reset voting history\n- Xóa early-win records\n- Khởi động lại đợt đề xuất mới\n\nBạn có chắc chắn?')) {
      // Xóa TẤT CẢ localStorage (toàn bộ cache)
      // XÓA TOÀN BỘ localStorage
      localStorage.clear();
      
      // RELOAD NGAY LẬP TỨC (không setTimeout)
      window.location.reload(true); // Force reload from server
    }
  };
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <svg className="w-7 h-7 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h2 className="text-slate-800 text-2xl font-bold">Đề Xuất Đầu Tư</h2>
        </div>
        <div className="flex space-x-3">
         

         

          <button
            onClick={onCreateClick}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold transition-all duration-200"
          >
            Đề xuất mới
          </button>
        </div>
      </div>
      
      {/* Voting Instructions */}
      {proposals.some(p => getProposalStatus(p, circulatingSupply) === 'active') && (
        <div className="bg-slate-50 rounded-lg p-4 mb-4">
          <div className="flex items-start space-x-3">
            <svg className="w-6 h-6 text-blue-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>     
            <div className="flex-1">
              <p className="text-slate-800 font-semibold mb-1">Cách Thức Bỏ Phiếu</p>
              <p className="text-slate-600 text-sm">
                Trong 1 đợt đầu tư, bạn chỉ có thể vote <span className="text-slate-700 font-semibold">1 đề xuất duy nhất</span>.
                <span className="text-slate-700 font-semibold"> Mỗi người = 1 phiếu</span> (không phụ thuộc số token sở hữu).
                Đợt kết thúc khi: <span className="text-slate-700 font-semibold">hết 7 ngày từ đề xuất đầu tiên</span> hoặc <span className="text-slate-700 font-semibold">≥50% người sở hữu đồng ý 1 đề xuất</span>
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Debug Info */}
     
      
      {/* Investment Round Status */}
      {currentRound && (
        <div className="bg-gray-800 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div>
                <h3 className="text-sm font-medium text-white">Đợt Đầu Tư Hiện Tại</h3>
                <p className="text-xs text-gray-400">
                  {currentRound.proposals.length} đề xuất • 
                  Bắt đầu: {new Date(currentRound.startTime).toLocaleString('vi-VN', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                  })} • 
                  Kết thúc: {new Date(currentRound.endTime).toLocaleString('vi-VN', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>
            <div className="text-right">
                {currentRound.isFinished ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                  Đã kết thúc
                </span>
              ) : (
                <div className="text-xs text-slate-600">
                  <div>Kết thúc: {new Date(currentRound.endTime).toLocaleString('vi-VN')}</div>
                  <div className="text-slate-600">Đang diễn ra</div>
                  <div className="text-slate-500">
                    Còn: {(() => {
                      const timeLeft = currentRound.endTime - currentTime.getTime();
                      if (timeLeft <= 0) return 'Đã hết hạn';
                      
                      const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
                      const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
                      
                      if (days > 0) return `${days}d ${hours}h ${minutes}m ${seconds}s`;
                      if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
                      if (minutes > 0) return `${minutes}m ${seconds}s`;
                      return `${seconds}s`;
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
          {currentRound.earlyWinner && (
            <div className="mt-2 text-xs text-slate-600">
              Kết thúc sớm - Đề xuất #{currentRound.earlyWinner.id} đã được phê duyệt
              <div className="text-slate-500">
                Thời gian: {new Date(currentRound.actualEndTime).toLocaleString('vi-VN')}
              </div>
            </div>
          )}
        </div>
      )}

      {/* User Ownership Status */}
      <div className="bg-slate-50 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div>
              <h3 className="text-sm font-medium text-slate-800">Quyền Vote Của Bạn</h3>
              <p className="text-xs text-slate-600">
                Sở hữu: <span className="text-slate-700 font-semibold">{userOwnership.formattedPercentage || '0%'}</span> VCDAO
              </p>
            </div>
          </div>
          <div className="text-right">
            {userOwnership.meetsMinimum ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                Được phép vote
              </span>
            ) : (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                Cần ≥1% để vote
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {(() => {
          // Lọc bỏ các proposals đã thắng (đã chuyển sang tab riêng) và các proposals trong đợt đã có early-win
          const activeProposals = proposals.filter(p => {
            const status = getProposalStatus(p, circulatingSupply);
            const shouldHide = shouldHideProposal(p);
            return status !== 'succeeded' && status !== 'executed' && status !== 'early-win' && !shouldHide;
          });

          if (activeProposals.length === 0 && proposals.length === 0) {
            return (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-slate-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold mb-2 text-slate-700">Chưa Có Đề Xuất Nào</h3>
                <p className="text-gray-400 mb-4">Hãy là người đầu tiên tạo đề xuất đầu tư</p>
                <button onClick={onCreateClick} className="px-6 py-2 bg-slate-800 text-white rounded-lg font-semibold hover:bg-slate-900">
                  Tạo Đề Xuất Đầu Tiên
                </button>
              </div>
            );
          }

          if (activeProposals.length === 0 && proposals.length > 0) {
            return (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                </div>
                <h3 className="text-xl font-semibold mb-2">Tất cả đề xuất đã kết thúc</h3>
                <p className="text-gray-400 mb-4">Các đề xuất đã thắng có thể xem trong tab "Đã Đầu Tư"</p>
                <button onClick={onCreateClick} className="px-6 py-2 bg-slate-800 text-white rounded-lg font-semibold hover:bg-slate-900">
                  Tạo Đề Xuất Mới
                </button>
              </div>
            );
          }

          return activeProposals.map((proposal) => (
            <div key={proposal.id} className="bg-white rounded-xl p-6 border border-slate-200">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-semibold mb-2">{proposal.title}</h3>
                  <p className="text-gray-400">{proposal.description}</p>
                </div>
                <div className="text-right">
                  <div className="px-3 py-1 rounded-full text-sm font-semibold bg-slate-100 text-slate-700">
                    {(() => {
                      const status = getProposalStatus(proposal, circulatingSupply);
                      if (status === 'early-win') return 'Thắng sớm';
                      if (status === 'executed') return 'Đã chuyển tiền';
                      if (status === 'succeeded') return 'Thắng cuộc';
                      if (status === 'pending') return 'Chờ bắt đầu';
                      if (status === 'active') return 'Đang vote';
                      if (status === 'defeated') return 'Thua cuộc';
                      return status.toUpperCase();
                    })()}
                  </div>
                  <p className="text-sm text-gray-400 mt-1">Proposal #{proposal.id}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-sm">
                <div>
                  <p className="text-gray-400">Số Tiền</p>
                  <p className="font-semibold">{(parseFloat(proposal.amount) / Math.pow(10, 18)).toLocaleString(undefined, {maximumFractionDigits: 6})} CFLR</p>
                </div>
                <div>
                  <p className="text-gray-400">Người Nhận</p>
                  <p className="font-mono">{formatAddress(proposal.recipient)}</p>
                </div>
                <div>
                  <p className="text-gray-400">Người Đề Xuất</p>
                  <p className="font-mono">{formatAddress(proposal.proposer)}</p>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-300">Đồng ý: <span className="text-white font-bold">{getVoterCount(proposal.id)} người</span></span>
                  <span className="text-gray-300">Tỷ lệ support: <span className="text-teal-400 font-bold">
                    {totalHolders > 0 ? ((getVoterCount(proposal.id) / totalHolders) * 100).toFixed(1) : 0}%
                  </span></span>
                </div>
                <div className="w-full bg-gray-800/60 rounded-full h-4 relative backdrop-blur-sm border border-teal-700/30">
                  {/* 50% threshold line - now visible on parent container */}
                  <div className="absolute top-0 left-1/2 w-0.5 h-full bg-yellow-500/40 z-10"></div>
                  <div
                    className="bg-gradient-to-r from-teal-600 via-teal-500 to-teal-400 h-4 rounded-full transition-all duration-500 shadow-lg shadow-teal-500/40"
                    style={{
                      width: `${
                        totalHolders > 0
                          ? Math.min((getVoterCount(proposal.id) / totalHolders) * 100, 100)
                          : 0
                      }%`
                    }}
                  >
                  </div>
                </div>
                <div className="flex justify-between text-xs text-gray-400 mt-1.5">
                  <span>0%</span>
                  <span className="text-yellow-500 font-semibold"> 50% (thắng sớm)</span>
                  <span>100%</span>
                </div>
              </div>

              <div className="flex space-x-3">
                {(() => {
                  const status = getProposalStatus(proposal, circulatingSupply);
                  const eligibility = votingEligibility[proposal.id];
                  const canVote = status === 'active' && (!eligibility || eligibility?.canVote === true || eligibility?.reason === 'timeout');
                  const isWon = status === 'early-win' || status === 'succeeded';
                  const isPending = status === 'pending';
                  
                  if (isPending) {
                    // Show exact countdown for any waiting time with real-time updates
                    const now = currentTime;
                    const timeUntilStart = proposal.voteStart - now;
                    const totalSeconds = Math.max(0, Math.floor(timeUntilStart / 1000));
                    const hours = Math.floor(totalSeconds / 3600);
                    const minutes = Math.floor((totalSeconds % 3600) / 60);
                    const seconds = totalSeconds % 60;
                    
                    const formatTime = () => {
                      if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
                      if (minutes > 0) return `${minutes}m ${seconds}s`;
                      return `${seconds}s`;
                    };
                    
                        return (
                      <div className="flex-1">
                        <div className={`p-4 border rounded-lg bg-slate-50 border-slate-200`}>
                          <div className="text-center">
                            <div className={`flex items-center justify-center space-x-2 mb-2 text-slate-700`}>
                              <span className="font-semibold">
                                {totalSeconds <= 0 
                                  ? 'Có thể vote ngay!' 
                                  : `Còn ${formatTime()} để bắt đầu vote`
                                }
                              </span>
                            </div>
                            <div className="text-sm text-slate-500 mb-3">
                              <p>Bắt đầu: {proposal.voteStart.toLocaleString('vi-VN')}</p>
                              <p>Hiện tại: {now.toLocaleString('vi-VN')}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  
                  if (status === 'active' || isWon) {
                    return (
                      <div className="flex-1 space-y-3">
                        {/* Radio Button Selection */}
                        <div className={`flex items-center space-x-4 p-3 rounded-lg ${
                          canVote ? 'bg-gray-800' : 'bg-gray-900 opacity-60'
                        }`}>
                          <input
                            type="radio"
                            id={`select-${proposal.id}`}
                            name="selectedProposal"
                            checked={selectedProposal === proposal.id}
                            onChange={() => {
                              if (canVote) setSelectedProposal(proposal.id);
                            }}
                            disabled={!canVote}
                            className="w-4 h-4 text-slate-700 focus:ring-slate-300 disabled:opacity-50"
                          />
                          <label htmlFor={`select-${proposal.id}`} className="text-sm font-medium flex-1">
                            {(() => {
                              const eligibility = votingEligibility[proposal.id];
                              if (!eligibility) {
                                return status === 'active' ? 'Chọn đề xuất này để vote' : 'Đang kiểm tra điều kiện vote...';
                              }
                              
                              switch (eligibility.reason) {
                                case 'already_voted':
                                  return <span className="text-white-800 font-semibold"> Bạn đã vote cho đề xuất này</span>;
                                case 'already_voted_in_round':
                                  return <span className="text-orange-400">Bạn đã vote đề xuất khác trong đợt này</span>;
                                case 'proposal_won':
                                  return <span className="text-slate-700">Đề xuất đã được đầu tư - không thể vote thêm</span>;
                                case 'insufficient_ownership':
                                  return (
                                    <div className="space-y-1">
                                      <span className="text-slate-500">Cần sở hữu ít nhất 1% VCDAO để vote</span>
                                      <div className="text-xs text-slate-500">
                                        Bạn đang sở hữu: {eligibility.ownershipInfo?.formattedPercentage || '0%'}
                                      </div>
                                    </div>
                                  );
                                case 'eligible':
                                  return 'Chọn đề xuất này để vote';
                                case 'timeout':
                                  return 'Chọn đề xuất này để vote';
                                default:
                                  return 'Không thể vote - vui lòng thử lại';
                              }
                            })()}
                          </label>
                        </div>
                        
                        {/* Vote Buttons - Only show if this proposal is selected and can vote */}
                        {selectedProposal === proposal.id && canVote && (
                          <div className="space-y-2">
                            <button
                              onClick={handleVote}
                              disabled={isLoading}
                              className="w-full py-3 px-4 rounded-lg font-bold text-lg bg-slate-800 hover:bg-slate-900 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isLoading ? 'Đang Vote...' : 'ĐỒNG Ý VỚI ĐỀ XUẤT NÀY'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
            </div>
          ));
        })()}
      </div>
    </div>
  );
}
