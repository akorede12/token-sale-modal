"use client"
import React, { useState, useEffect, useRef } from 'react';
import { BiSolidCopy } from 'react-icons/bi';
import { IoClose } from 'react-icons/io5';
import Image from 'next/image';
import Link from 'next/link';
import { ethers } from 'ethers';
import TokenPresaleABI from '@/components/contract/SalamPresale_new.abi.json';
import { useConnect, useAccount, useDisconnect } from 'wagmi';

declare global {
    interface Window {
        ethereum?: any;
        solana?: any;
    }
}

const SaleModal = ({ onClose }: { onClose: () => void }) => {
    const [currentPage, setCurrentPage] = useState(0);
    const [purchaseAmount, setPurchaseAmount] = useState(0);
    const [walletAddress, setWalletAddress] = useState('');

    const [isPurchasing, setIsPurchasing] = useState(false);
    const [purchaseError, setPurchaseError] = useState('');

    const [userTokenBalance, setUserTokenBalance] = useState('0');
    const [isLoadingTokenBalance, setIsLoadingTokenBalance] = useState(true);

    const [isCryptoDropdownOpen, setIsCryptoDropdownOpen] = useState(false);
    // const [selectedCrypto, setSelectedCrypto] = useState<string | undefined>();
    const [selectedCrypto, setSelectedCrypto] = useState("USDC");

    // var to store and keep track of currency conversions
    const [priceConvert, setPriceConvert] = useState<string | null>(null);

    const [payCrypto, setPayCrypto] = useState(false);
    const [payFiat, setPayFiat] = useState(false);

    const [isAgreed, setIsAgreed] = useState(false);

    const [notification, setNotification] = useState<{
        show: boolean;
        message: string;
        type: 'error' | 'success' | 'info';
    }>({ show: false, message: '', type: 'info' });

    const { connect, connectors } = useConnect();

    const { disconnect } = useDisconnect();

    const { address, isConnected } = useAccount();

    const [isAttemptingConnection, setIsAttemptingConnection] = useState(false);
    const [attemptedWallet, setAttemptedWallet] = useState<string | null>(null);

    const [ethPrice, setEthPrice] = useState<number | null>(null);
    const [isLoadingEthPrice, setIsLoadingEthPrice] = useState(false);

    const [coinImage, setCoinImage] = useState<string | null>(null);

    const contractAddress = "0x7541B0d690799908755C623df7D41d75A63cF9e7";
    const usdcAddress = "0xC1787137584340d7345fA9e33989AE95CA00f89c";
    /*
    PRESALE_ADDRESS: "0x7541B0d690799908755C623df7D41d75A63cF9e7",
    ENGINE_ADDRESS: "0x34eb50dbe07295A25638745b25EEEe3cbc7B98e9",
    USDC_ADDRESS: "0xC1787137584340d7345fA9e33989AE95CA00f89c",
    */

    const [currentPhasePrice, setCurrentPhasePrice] = useState(0.02);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const dropdown = document.getElementById('crypto-dropdown');
            const button = document.getElementById('crypto-dropdown-button');

            if (dropdown && button &&
                !dropdown.contains(event.target as Node) &&
                !button.contains(event.target as Node)) {
                setIsCryptoDropdownOpen(false);
            }
        };

        if (isCryptoDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isCryptoDropdownOpen]);
    useEffect(() => {
        fetchUserTokenBalance();
    }, [walletAddress]);
    useEffect(() => {
        if (currentPage === 3) {
            const timer = setTimeout(() => {
                fetchUserTokenBalance();
            }, 1100);

            return () => clearTimeout(timer);
        }

        if (currentPage !== 2) {
            walletConnectScrollExecuted.current = false;
        }

    }, [currentPage]);
    useEffect(() => {
        if (address) {
            setWalletAddress(address);
        }
    }, [address]);
    useEffect(() => {
        fetchEthPrice();
        fetchPhasePrice();

    }, []);

    const showNotification = (message: string, type: 'error' | 'success' | 'info' = 'info') => {
        setNotification({ show: true, message, type });
        // Auto hide after 5 seconds
        setTimeout(() => {
            setNotification(prev => ({ ...prev, show: false }));
        }, 5000);
    };

    const walletConnectScrollExecuted = useRef(false);

    const getCurrentPhasePrice = async (): Promise<number> => {
        try {
            let provider;
            if (typeof window.ethereum !== 'undefined') {
                provider = new ethers.BrowserProvider(window.ethereum);
            } else {
                // throw new Error('No Ethereum wallet found');
                showNotification("No Ethereum wallet found")
            }

            const contract = new ethers.Contract(contractAddress, TokenPresaleABI, provider);

            // Use getCurrentPhaseIndex which is available in your ABI
            const currentPhaseIndex = await contract.getCurrentPhaseIndex();

            // Map phase indices to prices based on contract logic
            const phasePrices: { [key: number]: number } = {
                0: 0.02,  // Phase 1: 0.02 USDC per Token
                1: 0.03,  // Phase 2: 0.03 USDC per Token  
                2: 0.045, // Phase 3: 0.045 USDC per Token
                3: 0.06   // Phase 4: 0.06 USDC per Token
            };

            return phasePrices[Number(currentPhaseIndex)] || 0.02;
        } catch (error) {
            console.error('Failed to fetch current phase price:', error);
            return 0.02; // Default fallback price
        }
    };

    const fetchPhasePrice = async () => {
        const price = await getCurrentPhasePrice();
        setCurrentPhasePrice(price);
    };

    const fetchEthPrice = async () => {
        setIsLoadingEthPrice(true);
        try {
            // Alternative API endpoint that's more reliable
            const response = await fetch(
                'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd'
            );
            const data = await response.json();

            if (data && data.ethereum && data.ethereum.usd) {
                setEthPrice(data.ethereum.usd);
            } else {
                // Fallback if the API structure is different
                throw new Error('Invalid API response structure');
            }
        } catch (error) {
            console.error('Failed to fetch ETH price:', error);
            // Try another fallback API
            try {
                const backupResponse = await fetch(
                    'https://api.binance.com/api/v3/ticker/price?symbol=ETHUSDT'
                );
                const backupData = await backupResponse.json();
                if (backupData && backupData.price) {
                    setEthPrice(parseFloat(backupData.price));
                } else {
                    setEthPrice(null); // Final fallback price
                }
            } catch (backupError) {
                console.error('Backup API also failed:', backupError);
                setEthPrice(null); // Final fallback price
            }
        } finally {
            setIsLoadingEthPrice(false);
        }
    };

    const fetchUserTokenBalance = async () => {
        if (!walletAddress) return;

        try {
            setIsLoadingTokenBalance(true);
            let provider;
            if (typeof window.ethereum !== 'undefined') {
                provider = new ethers.BrowserProvider(window.ethereum);
            } else {
                return;
            }

            const contract = new ethers.Contract(contractAddress, TokenPresaleABI, provider);

            // Use getUserPresaleData to get the user's Token balance
            const userData = await contract.getUserPresaleData(walletAddress);
            const TokenAmount = ethers.formatEther(userData.TokenAmount);

            setUserTokenBalance(TokenAmount);
        } catch (error) {
            showNotification('Failed to fetch user Token balance:', "error");
            setUserTokenBalance('0');
        } finally {
            setIsLoadingTokenBalance(false);
        }
    };

    const storeUserDataToBackend = async (userAddress: string, receipt: any, purchaseAmount: number) => {
        try {
            const provider = new ethers.BrowserProvider(window.ethereum);
            const contract = new ethers.Contract(contractAddress, TokenPresaleABI, provider);

            // Use getCurrentPhaseIndex to get the current phase
            const currentPhaseIndex = await contract.getCurrentPhaseIndex();

            const phaseNames = ["Phase 1", "Phase 2", "Phase 3", "Phase 4"];
            const phaseName = phaseNames[Number(currentPhaseIndex)] || "Unknown Phase";

            // Calculate amount paid based on selected cryptocurrency
            let amountPaid: number;
            let paymentCurrency: string;

            if (selectedCrypto === 'ETH' && ethPrice) {
                amountPaid = purchaseAmount * currentPhasePrice; // Convert to USD equivalent
                paymentCurrency = "ETH";
            } else if (selectedCrypto === 'USDC') {
                amountPaid = purchaseAmount * currentPhasePrice; // USDC amount equals USD amount
                paymentCurrency = "USDC";
            } else {
                amountPaid = purchaseAmount * currentPhasePrice;
                paymentCurrency = "USD";
            }

            const userDataPayload = {
                phase: phaseName,
                wallet: userAddress,
                amountPaid: amountPaid,
                tokensReceived: purchaseAmount,
                paymentCurrency: paymentCurrency,
                tokenRate: currentPhasePrice,
                metadata: {
                    transactionHash: receipt.hash,
                    network: "baseSepolia",
                }
            };

            console.log('User Data Payload:', userDataPayload);

            // Use no-cors mode to avoid CORS errors - the request will be sent but we can't read the response
            try {
                await fetch('https://presale-j4ih.onrender.com/api/presale/transactions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    mode: 'no-cors', // This prevents CORS errors but we get an opaque response
                    body: JSON.stringify(userDataPayload)
                });
                console.log('Transaction data sent to backend (no-cors mode)');
            } catch (noCorsError) {
                console.warn('No-cors request failed, but purchase was successful');
                // Silently continue - this is non-critical
            }

        } catch (error: any) {
            console.warn('Error in storeUserDataToBackend:', error);
            // Don't show notification to user since purchase was successful
            // This is a non-critical operation
        }
    };


    // Page 1: Buy Page (Updated with presale interface logic)
    const renderBuyPage = () => {

        const calculateTokensToReceive = (amount: string): string => {
            if (!amount) return '0';
            try {
                let usdAmount = parseFloat(amount);

                // If ETH is selected, convert ETH amount to USD first
                if (selectedCrypto === 'ETH') {
                    if (!ethPrice) {
                        showNotification('ETH price not available', 'error');
                        return '0';
                    } else {
                        usdAmount = parseFloat(amount) * ethPrice;
                    }
                }
                // If USDC is selected, amount is already in USD (1 USDC = 1 USD)

                if (isNaN(usdAmount) || usdAmount <= 0) return '0';

                const tokens = usdAmount / currentPhasePrice; // 1 Token = $0.02, so divide USD amount by 0.02
                return tokens.toFixed(2);
            } catch {
                return '0';
            }
        };

        const handleAmountChange = (value: string) => {
            if (value && !isNaN(Number(value)) && Number(value) > 0) {
                const tokens = calculateTokensToReceive(value);
                setPurchaseAmount(Number(tokens));
            } else {
                setPurchaseAmount(0);
            }
        };

        const getInputPlaceholder = () => {
            if (selectedCrypto === 'ETH') {
                return 'Enter the amount in ETH you want to purchase';
            } else if (selectedCrypto === 'USDC') {
                return 'Enter the amount in USDC you want to purchase';
            }
            return 'Enter the amount in USD you want to purchase';
        };

        const handleCoinSelect = (crypto: string) => {
            setSelectedCrypto(crypto);
            setIsCryptoDropdownOpen(false);
            setPurchaseAmount(0);

            // Update price conversion display based on selected cryptocurrency
            if (crypto === 'ETH' && ethPrice) {
                const ethToToken = ethPrice / currentPhasePrice; // How many Token you get for 1 ETH
                const ethForOneToken = 1 / ethToToken; // How much ETH for 1 Token
                setPriceConvert(
                    `1 ETH = ${ethToToken.toLocaleString(undefined, { maximumFractionDigits: 2 })} $Token`
                );
            } else if (crypto === 'USDC') {
                // USDC is pegged to USD, so conversion is straightforward
                const usdcToToken = 1 / currentPhasePrice; // 1 USDC = 50 Token (since 1 Token = $0.02)
                setPriceConvert(`1 $Token = $ ${currentPhasePrice}`);
            }
        };

        const getConversionText = () => {
            if (selectedCrypto === 'ETH' && ethPrice) {
                const ethForOneToken = currentPhasePrice / ethPrice; // ETH needed for 1 Token
                return `1 $Token = ${ethForOneToken.toFixed(6)} ETH`;
            } else if (selectedCrypto === 'USDC') {
                return `1 $Token = $ ${currentPhasePrice}`;
            }
            return `1 $Token = $ ${currentPhasePrice}`;
        };

        return (
            <div className="mb-2">
                <h2 className="font-semibold text-white py-2 mb-1">Select Amount</h2>

                <div id='purchase' className='py-6 justify-between text-xs'>
                    <div id='labels' className='justify-between flex w-full'>
                        <div className='justify-start w-[60%] text-[10px] text-[#DEE2F7] flex mx-1 gap-5'>
                            <span className=''>Purchase Amount</span>
                            <span className='font-bold'>{getConversionText()} </span>
                        </div>
                        <div id='youGet' className='justify-end w-[40%]'>
                            <span className='text-[#DEE2F7] ml-2'>You get:</span>
                        </div>
                    </div>

                    <div id='amount' className='justify-between flex gap-1'>
                        <div className='justify-start w-[60%]'>
                            <div className='relative'>
                                <div className='absolute left-2 top-1/2 transform -translate-y-1/2 flex gap-1 items-center pt-2'>
                                    <div className="relative">
                                        <button
                                            type="button"
                                            id="crypto-dropdown-button"
                                            onClick={() => setIsCryptoDropdownOpen(!isCryptoDropdownOpen)}
                                            className="flex items-center focus:outline-none gap-1 hover:bg-gray-500
                                        p-1 py-2 rounded-lg"
                                        >
                                            <Image
                                                src={
                                                    selectedCrypto === 'ETH' ? "/eth.svg" : "/usdc.svg"
                                                }
                                                alt={selectedCrypto || "Currency"}
                                                width={14}
                                                height={12}
                                                className=""
                                            />
                                            <Image
                                                src="/down.svg"
                                                alt="Select cryptocurrency"
                                                width={10}
                                                height={10}
                                                className="cursor-pointer"
                                            />
                                        </button>

                                        {isCryptoDropdownOpen && (
                                            <div
                                                id="crypto-dropdown"
                                                className="absolute top-full left-0 mt-1 w-32 bg-[#000414] border border-[#DEE2F7]/20 rounded-3xl shadow-3xl"
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => handleCoinSelect('ETH')}
                                                    className="w-full text-left px-3 py-2 hover:bg-[#DEE2F7]/10 flex items-center gap-2 rounded-t-3xl"
                                                >
                                                    <Image src="/eth.svg" alt="ETH" width={16} height={16} />
                                                    <span>ETH</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleCoinSelect('USDC')}
                                                    className="w-full text-left px-3 py-2 hover:bg-[#DEE2F7]/10 flex items-center gap-2 rounded-b-3xl"
                                                >
                                                    <Image src="/usdc.svg" alt="USDC" width={16} height={16} />
                                                    <span>USDC</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <input
                                    type="number"
                                    id="amount"
                                    name="amount"
                                    placeholder={getInputPlaceholder()}
                                    onChange={(e) => handleAmountChange(e.target.value)}
                                    className='mt-2 border-2 border-[#DEE2F7]/12 rounded-lg p-2 pl-10 bg-[#DEE2F7]/12 focus:outline-none w-full'
                                    required
                                />
                            </div>
                        </div>
                        <div id='youGet' className='justify-end w-[40%]'>
                            <div className='mt-2 border-2 rounded-lg p-2 bg-[#DEE2F7]/12 focus:outline-none border-[#DEE2F7]/12 overflow-x-auto font-bold text-center'>
                                {`${purchaseAmount > 0 ? purchaseAmount.toFixed(2) : '0'} Token`}
                            </div>
                        </div>
                    </div>
                </div>

                <p className='text-sm mb-2'>Mode of payment</p>
                <div className="flex w-full gap-1 md:justify-between lg:justify-between md:flex-row flex-col">
                    {/* <button
                        type="button"
                        // ref={payCryptoRef}
                        onClick={() => setPayCrypto(true)}
                        // onBlur={() => setPayCrypto(false)}
                        className='text-left w-full md:w-[50%] lg:w-[50%] px-2 py-4 rounded-xl font-bold text-sm bg-[#DEE2F7]/8  text-[#DEE2F7] flex items-center justify-between hover:bg-[#DEE2F7]/12 hover:border-[#DEE2F7] hover:border-2 transition-colors duration-200 focus:bg-[#DEE2F7]/12 focus:border-[#DEE2F7] focus:border-2'
                    >
                        <span className='justify-start'>Pay with crypto</span>
                        <div className="relative flex pointer-events-none overflow-hidden justify-end">
                            <Image
                                src="/modalCoins.svg"
                                alt="Search"
                                width={60}
                                height={35}
                                className=""
                            />
                        </div>
                    </button> */}
                    <button
                        type="button"
                        onClick={() => {
                            setPayCrypto(true);
                            setPayFiat(false);
                        }}
                        className={`text-left w-full md:w-[50%] lg:w-[50%] px-2 py-4 rounded-xl font-bold text-sm text-[#DEE2F7] flex items-center justify-between transition-colors duration-200 ${payCrypto
                            ? 'bg-[#DEE2F7]/12 border-[#DEE2F7] border-2'
                            : 'bg-[#DEE2F7]/8 border-transparent border-2'
                            } hover:bg-[#DEE2F7]/12 hover:border-[#DEE2F7] active:bg-[#DEE2F7]/12 active:border-[#DEE2F7]`}
                    >
                        <span className='justify-start'>Pay with crypto</span>
                        <div className="relative flex pointer-events-none overflow-hidden justify-end">
                            <Image
                                src="/modalCoins.svg"
                                alt="Search"
                                width={60}
                                height={35}
                                className=""
                            />
                        </div>
                    </button>
                    <button
                        type="button"
                        onClick={() => setPayFiat(true)}
                        className='text-left w-full md:w-[50%] lg:w-[50%] px-2 py-4 rounded-xl font-bold text-sm bg-[#DEE2F7]/8 border-[#DEE2F7] text-[#DEE2F7] flex items-center
                        hover:bg-[#DEE2F7]/12 hover:border-[#DEE2F7] hover:border-2 transition-colors duration-200
                        disabled:bg-gray-900 disabled:border-gray-900 disabled:text-gray-500 disabled:cursor-not-allowed
                        '
                        disabled
                    >
                        Pay with card
                    </button>
                </div>

                <div className='pt-6'>
                    <button
                        type="button"
                        onClick={() => {
                            if (purchaseAmount > 0) {
                                setCurrentPage(1);
                            } else {
                                showNotification('Please enter a valid purchase amount', 'error');
                            }
                        }}
                        disabled={!payCrypto}
                        // disabled={!setPayFiat}
                        className='bg-[#DEE2F7] text-black font-bold rounded-3xl p-2 w-full disabled:bg-gray-400 disabled:cursor-not-allowed'
                    >
                        BUY NOW
                    </button>
                </div>
            </div>
        );
    };

    // Page 2: Terms of Service
    const renderTermsPage = () => (
        <div className="mb-2">
            <h2 className="text-2xl font-bold mb-4">Terms of Service</h2>

            <div id='textBox' className='backdrop-blur-[10px] bg-gradient-to-b from-[rgba(40,62,164,0.8)] to-[rgba(22,137,141,0.8)] rounded-3xl p-1'>
                <div id='text' className="max-h-60 overflow-y-auto text-xs text-[#DEE2F7] rounded-3xl">
                    <div className="bg-black p-4 rounded-xl">
                        <div className='py-2 pr-4'>
                            <p className="mb-3">
                                By participating in the Token Token Presale, you agree to the following:
                            </p>

                            <ul className="list-disc list-inside space-y-2">
                                <li>Eligibility: You must be at least 18 years old and not a citizen or resident of any restricted jurisdiction.</li>
                                <li>Utility Token: Token Tokens (Token) are utility-based, not securities, and do not represent ownership, equity, or profit rights in Tokenanda Labs Inc.</li>
                                <li>Non-Refundable: All token purchases are final and non-refundable, except where required by law.</li>
                                <li>Risks: The value of Token Tokens and other cryptocurrencies is highly volatile and may result in total loss. You participate at your own risk.</li>
                                <li>Compliance: You may be required to complete KYC/AML verification. Participation is subject to all applicable laws and regulations.</li>
                                <li>No Advice: Tokenanda does not provide investment, tax, or financial advice. Please consult independent professionals before participating.</li>
                                <li>Transactions: Cryptocurrency transactions are irreversible. Ensure wallet addresses are correct before contributing.</li>
                            </ul>

                            <p className="mt-4">
                                Please read our full Terms of Service and Privacy Policy on our website before proceeding.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            {/* <div id='check' className='py-4 flex'>
                <div className='backdrop-blur-[1px] bg-gradient-to-b from-[rgba(40,62,164,0.8)] to-[rgba(22,137,141,0.8)] rounded-lg'>
                    <input
                        name='agree'
                        type='checkbox'
                        className='w-6 bg-black rounded-lg  focus:outline-none cursor-pointer'
                        checked={isAgreed}
                        onChange={(e) => setIsAgreed(e.target.checked)}
                    />
                </div>

                <span className='pl-2 pt-1 text-xs'>
                    I agree to all the terms above and the others detailed
                    <Link
                        href={"/"}
                        className='px-1 underline'
                    >
                        here
                    </Link>
                </span>
            </div> */}
            <div id='check' className='py-4 flex items-start'>
                <div className='backdrop-blur-[1px] bg-gradient-to-b from-[rgba(40,62,164,0.8)] to-[rgba(22,137,141,0.8)] rounded-lg'>
                    <div className="checkbox-container" onClick={() => setIsAgreed(!isAgreed)}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect x="1" y="1" width="22" height="22" rx="7" fill="#0A1029" />
                            <rect x="1" y="1" width="22" height="22" rx="7" stroke="url(#paint0_linear_671_588)" strokeWidth="2" />
                            <path
                                id="checkmark"
                                d="M6 12L10 16L18 8"
                                stroke="#FFFFFF"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                fill="none"
                                opacity={isAgreed ? "1" : "0"}
                                style={{
                                    transition: 'all 0.3s ease',
                                    strokeDasharray: isAgreed ? '24' : '0',
                                    strokeDashoffset: isAgreed ? '0' : '24'
                                }}
                            />
                            <defs>
                                <linearGradient id="paint0_linear_671_588" x1="12" y1="0" x2="12" y2="24" gradientUnits="userSpaceOnUse">
                                    <stop stopColor="#283EA4" />
                                    <stop offset="1" stopColor="#16898D" />
                                </linearGradient>
                            </defs>
                        </svg>
                    </div>
                </div>

                <span className='pl-2 pt-1 text-xs'>
                    I agree to all the terms above and the others detailed
                    <Link
                        href={"/"}
                        className='px-1 underline'
                    >
                        here
                    </Link>
                </span>
            </div>

            <div id='buttons' className="flex gap-3 pt-4">
                {/* <button
                    type="button"
                    onClick={() => setCurrentPage(0)}
                    className='bg-transparent border border-[#DEE2F7] text-[#DEE2F7] font-bold rounded-3xl p-2 w-1/2 hover:bg-[#DEE2F7]/10'
                >
                    BACK
                </button> */}

                <button
                    type="button"
                    onClick={() => setCurrentPage(2)}
                    disabled={!isAgreed}
                    className='bg-[#DEE2F7] text-black font-bold rounded-3xl p-2 w-full disabled:bg-gray-400 disabled:text-gray-600 disabled:cursor-not-allowed'
                >
                    CONTINUE
                </button>
            </div>
        </div>
    );

    const renderWalletConnectPage = () => {

        const handlePurchase = async () => {
            if (!walletAddress) {
                showNotification('Please connect your wallet first', 'error');
                return;
            }

            if (purchaseAmount <= 0) {
                showNotification('Please enter a valid purchase amount', 'error');
                return;
            }

            setIsPurchasing(true);
            setPurchaseError('');

            try {
                let provider;
                if (typeof window.ethereum !== 'undefined') {
                    provider = new ethers.BrowserProvider(window.ethereum);
                } else {
                    throw new Error('No Ethereum wallet found. Please install MetaMask.');
                    // showNotification("No Ethereum wallet found. Please install MetaMask.")
                }

                const signer = await provider.getSigner();
                const userAddress = await signer.getAddress();

                const contract = new ethers.Contract(
                    contractAddress,
                    TokenPresaleABI,
                    signer
                );

                const status = await contract.getStatus();
                if (Number(status) !== 1) {
                    showNotification('Presale is not active');
                }

                // Handle ETH purchase
                if (selectedCrypto === 'ETH') {
                    if (!ethPrice) {
                        showNotification('ETH price not available', 'error');
                        setIsPurchasing(false);
                        return;
                    }
                    const ethAmount = (purchaseAmount * currentPhasePrice) / ethPrice;
                    const ethAmountInWei = ethers.parseEther(ethAmount.toFixed(6));

                    // Check ETH balance
                    const ethBalance = await provider.getBalance(userAddress);
                    if (ethBalance < ethAmountInWei) {
                        throw new Error(`Insufficient ETH balance. You have ${ethers.formatEther(ethBalance)} ETH but need ${ethers.formatEther(ethAmountInWei)} ETH`);
                    }

                    try {
                        // For ETH purchases, use tokenId 0 and pass value in the transaction
                        await contract.buy.staticCall(0, 0, { value: ethAmountInWei });
                    } catch (simError: any) {
                        showNotification('❌ Simulation failed - transaction would revert!', "error");
                        throw new Error(`Transaction simulation failed: ${simError.message}`);
                    }

                    const tx = await contract.buy(0, 0, { value: ethAmountInWei });
                    const receipt = await tx.wait();

                    if (receipt.status === 1) {
                        setCurrentPage(3);
                        storeUserDataToBackend(userAddress, receipt, purchaseAmount);
                    } else {
                        throw new Error('Transaction failed during execution');
                    }
                }

                // Handle USDC purchase
                else if (selectedCrypto === 'USDC') {
                    const usdcAbi = [
                        "function balanceOf(address account) external view returns (uint256)",
                        "function decimals() external view returns (uint8)",
                        "function approve(address spender, uint256 amount) external returns (bool)",
                        "function allowance(address owner, address spender) external view returns (uint256)"
                    ];

                    const usdcContract = new ethers.Contract(usdcAddress, usdcAbi, signer);

                    const usdcBalance = await usdcContract.balanceOf(userAddress);
                    const usdcDecimals = await usdcContract.decimals();

                    const usdAmount = purchaseAmount * currentPhasePrice;
                    const usdcAmountInWei = ethers.parseUnits(usdAmount.toFixed(6), usdcDecimals);

                    if (usdcBalance < usdcAmountInWei) {
                        throw new Error(`Insufficient USDC balance. You have ${ethers.formatUnits(usdcBalance, usdcDecimals)} USDC but need ${ethers.formatUnits(usdcAmountInWei, usdcDecimals)} USDC`);
                    }

                    const approvalAmount = usdcAmountInWei * BigInt(110) / BigInt(100);
                    const currentAllowance = await usdcContract.allowance(userAddress, contractAddress);

                    if (currentAllowance < usdcAmountInWei) {
                        const approveTx = await usdcContract.approve(contractAddress, approvalAmount);
                        const approveReceipt = await approveTx.wait();
                        await new Promise(resolve => setTimeout(resolve, 3000));

                        const newAllowance = await usdcContract.allowance(userAddress, contractAddress);
                        if (newAllowance < usdcAmountInWei) {
                            throw new Error('Approval failed to update properly');
                        }
                    }

                    try {
                        await contract.buy.staticCall(usdcAmountInWei, 1);
                    } catch (simError: any) {
                        console.log('❌ Simulation failed - transaction would revert!', `Transaction simulation failed: ${simError.message}`)
                        showNotification('❌ Simulation failed - transaction would revert!', "error");
                        throw new Error(`Transaction simulation failed: ${simError.message}`);
                    }

                    const tx = await contract.buy(usdcAmountInWei, 1);
                    const receipt = await tx.wait();

                    if (receipt.status === 1) {
                        setCurrentPage(3);
                        // await storeUserDataToBackend(userAddress, receipt, purchaseAmount);
                        storeUserDataToBackend(userAddress, receipt, purchaseAmount);
                    } else {
                        throw new Error('Transaction failed during execution');
                    }
                }

            } catch (error: any) {
                // Enhanced error handling based on the script's error mapping
                if (error.message.includes('user rejected transaction') || error.code === 4001 || error.code === 'ACTION_REJECTED') {
                    setPurchaseError('Transaction was rejected by user.');
                } else if (error.message.includes('Presale is not active')) {
                    setPurchaseError('The presale is not currently active.');
                } else if (error.message.includes('Insufficient') || error.message.includes('Need')) {
                    setPurchaseError(error.message);
                } else if (error.message.includes('Transaction simulation failed')) {
                    setPurchaseError(`Transaction would fail: ${error.message.replace('Transaction simulation failed: ', '')}`);
                } else if (error.message.includes('Presale__')) {
                    const errorMatch = error.message.match(/Presale__([A-Za-z_]+)/);
                    if (errorMatch) {
                        const errorName = errorMatch[1].replace(/([A-Z])/g, ' $1').trim();
                        setPurchaseError(`Presale restriction: ${errorName}`);
                    } else {
                        setPurchaseError('Contract error occurred. Please try again.');
                    }
                } else if (error.code === 'INSUFFICIENT_FUNDS') {
                    setPurchaseError('Insufficient ETH for gas fee.');
                } else {
                    setPurchaseError(`Failed to complete purchase: ${error.message || 'Unknown error'}`);
                }
            } finally {
                setIsPurchasing(false);
            }
        };

        const handleWalletConnect = async (walletId: string) => {
            if (isAttemptingConnection) return;

            setIsAttemptingConnection(true);
            setAttemptedWallet(walletId);

            try {
                // Set a connection timeout
                const timeoutId = setTimeout(() => {
                    showNotification('Connection timeout', 'error');
                    disconnect();
                    setIsAttemptingConnection(false);
                }, 30000);

                // Map wallet IDs to connector IDs
                const connectorMap: { [key: string]: string } = {
                    metaMask: 'io.metamask',
                    trustWallet: 'injected', //'trust',
                    phantom: 'injected', //'phantom',
                    walletConnect: 'walletConnect'
                };

                const connectorId = connectorMap[walletId];
                const connector = connectors.find(c => c.id === connectorId);

                if (!connector) {
                    showNotification('Wallet connector not found', 'error');
                    setIsAttemptingConnection(false);
                    clearTimeout(timeoutId);
                    return;
                }

                // Special handling for Phantom when MetaMask is present
                if (walletId === "phantom" && window.ethereum?.isMetaMask && !(window as any).phantom?.ethereum) {
                    showNotification('Please open Phantom app or disable MetaMask to connect', 'info');
                    setIsAttemptingConnection(false);
                    clearTimeout(timeoutId);
                    return;
                }

                connect({ connector }, {
                    onError: (error: any) => {
                        clearTimeout(timeoutId);
                        console.error("Connection error:", error);

                        let errorMessage = `Failed to connect: ${error.message}`;
                        if (error.message.includes('user rejected') || error.code === 4001) {
                            errorMessage = 'Connection was cancelled';
                        } else if (error.message.includes('not installed')) {
                            errorMessage = `${walletId} not detected. Please install it first.`;
                        }

                        showNotification(errorMessage, 'error');
                        disconnect();
                        setIsAttemptingConnection(false);
                    },
                    onSuccess: async () => {
                        clearTimeout(timeoutId);
                        showNotification('Wallet connected successfully!', 'success');

                        setTimeout(() => {
                            // Target the modal container that has overflow-y-auto
                            const modalContainer = document.querySelector('.max-h-140.overflow-y-auto');
                            if (modalContainer) {
                                modalContainer.scrollTo({
                                    top: modalContainer.scrollTop + 100,
                                    behavior: 'smooth'
                                });
                            }
                        }, 300);

                        setIsAttemptingConnection(false);
                    }
                });

            } catch (error: any) {
                console.error("Connection error:", error);
                showNotification(`Failed to connect: ${error.message}`, 'error');
                disconnect();
                setIsAttemptingConnection(false);
            }
        };

        if (walletAddress && !walletConnectScrollExecuted.current) {
            walletConnectScrollExecuted.current = true;
            // Use setTimeout to ensure DOM is ready
            setTimeout(() => {
                const modalContainer = document.querySelector('.max-h-140.overflow-y-auto');
                if (modalContainer) {
                    modalContainer.scrollTo({
                        top: modalContainer.scrollTop + 100,
                        behavior: 'smooth'
                    });
                }
            }, 300);
        }

        return (
            <div id='walletConnect' className="">
                <h2 className="text-xl font-bold">Connect Wallet</h2>
                <p className="text-[#DEE2F7] mb-2 text-sm">Connect your wallet to complete your purchase of {purchaseAmount.toFixed(2)} Token</p>

                {purchaseError && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                        {purchaseError}
                    </div>
                )}

                <div className="space-y-2 mb-2">
                    {/* WalletConnect */}
                    <button
                        type="button"
                        onClick={() => handleWalletConnect("walletConnect")}
                        disabled={isPurchasing || isAttemptingConnection}
                        className="w-full p-4 rounded-3xl border-2 border-[#DEE2F7]/20 bg-[#DEE2F7]/8 hover:bg-[#DEE2F7]/12 text-white flex items-center justify-between transition-colors disabled:opacity-50 px-6"
                    >
                        <div className='flex gap-4'>
                            <Image
                                src={'/wc.svg'}
                                width={24}
                                height={24}
                                alt="WalletConnect"
                            />
                            <span className="font-semibold">Wallet Connect</span>
                        </div>
                        <div>
                            <Image
                                src={'/ArrowSquareOut2.svg'}
                                width={24}
                                height={24}
                                alt="Connect"
                            />
                        </div>
                    </button>

                    {/* Trust Wallet */}
                    <button
                        type="button"
                        onClick={() => handleWalletConnect("trustWallet")}
                        disabled={isPurchasing || isAttemptingConnection}
                        className="w-full p-4 rounded-3xl border-2 border-[#DEE2F7]/20 bg-[#DEE2F7]/8 hover:bg-[#DEE2F7]/12 text-white flex items-center justify-between transition-colors disabled:opacity-50 px-6"
                    >
                        <div className='flex gap-4'>
                            <Image
                                src={'/Trust_Core.svg'}
                                width={26}
                                height={30}
                                alt="Trust Wallet"
                                className=''
                            />
                            <span className="font-semibold">Trust Wallet</span>
                        </div>
                        <div>
                            <Image
                                src={'/ArrowSquareOut2.svg'}
                                width={24}
                                height={24}
                                alt="Connect"
                            />
                        </div>
                    </button>

                    {/* MetaMask */}
                    <button
                        type="button"
                        onClick={() => handleWalletConnect("metaMask")}
                        disabled={isPurchasing || isAttemptingConnection}
                        className="w-full p-4 rounded-3xl border-2 border-[#DEE2F7]/20 bg-[#DEE2F7]/8 hover:bg-[#DEE2F7]/12 text-white flex items-center justify-between transition-colors disabled:opacity-50 px-6"
                    >
                        <div className='flex gap-4'>
                            <Image
                                src={'/MetaMask.svg'}
                                width={24}
                                height={24}
                                alt="MetaMask"
                            />
                            <span className="font-semibold">MetaMask</span>
                        </div>
                        <div>
                            <Image
                                src={'/ArrowSquareOut2.svg'}
                                width={24}
                                height={24}
                                alt="Connect"
                            />
                        </div>
                    </button>

                    {/* Phantom */}
                    <button
                        type="button"
                        onClick={() => handleWalletConnect("phantom")}
                        disabled={isPurchasing || isAttemptingConnection}
                        className="w-full p-4 rounded-3xl border-2 border-[#DEE2F7]/20 bg-[#DEE2F7]/8 hover:bg-[#DEE2F7]/12 text-white flex items-center justify-between transition-colors disabled:opacity-50 px-6"
                    >
                        <div className='flex gap-4'>
                            <Image
                                src={'/Phantom.svg'}
                                width={24}
                                height={24}
                                alt="Phantom"
                            />
                            <span className="font-semibold">Phantom</span>
                        </div>
                        <div>
                            <Image
                                src={'/ArrowSquareOut2.svg'}
                                width={24}
                                height={24}
                                alt="Connect"
                            />
                        </div>
                    </button>
                </div>

                {walletAddress && (
                    <div className="mb-2 px-4 py-2 bg-[#DEE2F7]/8 rounded-lg border border-[#DEE2F7]/20">
                        <div className="flex justify-between items-center">
                            <span className="text-[#DEE2F7]">Connected Wallet:</span>
                            <span className="font-semibold text-white flex items-center gap-2">
                                {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                                <BiSolidCopy
                                    className="cursor-pointer hover:text-primary"
                                    onClick={() => navigator.clipboard.writeText(walletAddress)}
                                />
                            </span>
                        </div>
                        <div className="flex justify-between items-center mt-2">
                            <span className="text-[#DEE2F7]">Purchase Amount:</span>
                            <span className="font-semibold text-white">{purchaseAmount.toFixed(2)} Token</span>
                        </div>
                        <div className="flex justify-between items-center mt-2">
                            <span className="text-[#DEE2F7]">Total Cost:</span>
                            <span className="font-semibold text-white">
                                {selectedCrypto === 'ETH' && ethPrice
                                    ? `${((purchaseAmount * currentPhasePrice) / ethPrice).toFixed(6)} ETH`
                                    : selectedCrypto === 'USDC'
                                        ? `${(purchaseAmount * currentPhasePrice).toFixed(2)} USDC`
                                        : `$${(purchaseAmount * currentPhasePrice).toFixed(2)}`
                                }
                            </span>
                        </div>
                    </div>
                )}

                <div className="flex gap-3 pt-1">
                    <button
                        type="button"
                        onClick={handlePurchase}
                        disabled={!walletAddress || isPurchasing}
                        className='bg-[#DEE2F7] text-black font-bold rounded-3xl p-2 w-full disabled:bg-gray-400 disabled:cursor-not-allowed'
                    >
                        {isPurchasing ? 'PURCHASING...' : 'CONFIRM PURCHASE'}
                    </button>
                </div>
            </div>
        );
    };

    const renderConfirmationPage = () => {
        return (
            <div className="">
                <h2 className="text-2xl font-bold">Purchase Complete!</h2>

                <div className="gradient-border-wrapper text-sm text-[#DEE2F7] px-4">
                    <div className="bg-black p-4 rounded-xl">
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-[#DEE2F7]">Wallet Address:</span>
                                <span className="font-semibold text-white flex items-center gap-2">
                                    {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                                    <BiSolidCopy
                                        className="cursor-pointer hover:text-primary"
                                        onClick={() => navigator.clipboard.writeText(walletAddress)}
                                    />
                                </span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-[#DEE2F7]">Your Token Balance:</span>
                                <span className="font-semibold text-white">
                                    {isLoadingTokenBalance ? 'Loading...' : `${parseFloat(userTokenBalance).toFixed(2)} Token`}
                                </span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-[#DEE2F7]">Recent Purchase:</span>
                                <span className="font-semibold text-white">{purchaseAmount.toFixed(2)} Token</span>
                            </div>

                            <div className="flex justify-between items-center">
                                <span className="text-[#DEE2F7]">Total Cost:</span>
                                <span className="font-semibold text-white">
                                    ${(purchaseAmount * currentPhasePrice).toFixed(2)} USD
                                </span>
                            </div>

                            <div className="border-t border-[#DEE2F7]/20 pt-2">
                                <div className="flex justify-between items-center">
                                    <span className="text-[#DEE2F7]">Transaction Status:</span>
                                    <span className="font-semibold text-green-400">Completed</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-center text-sm text-[#DEE2F7] mb-2">
                    <p>Your tokens have been successfully purchased.</p>
                    <p className="mt-2">You will be able to claim when the presale ends</p>
                </div>

                <div className="flex gap-3 pt-2">
                    <button
                        type="button"
                        onClick={() => setCurrentPage(0)}
                        className='bg-transparent border border-[#DEE2F7] text-[#DEE2F7] font-bold rounded-3xl p-2 w-1/2 hover:bg-[#DEE2F7]/10'
                    >
                        BUY MORE
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className='bg-[#DEE2F7] text-black font-bold rounded-3xl p-2 w-1/2'
                    >
                        CLOSE
                    </button>
                </div>
            </div>
        );
    };

    const getPageTitle = () => {
        switch (currentPage) {
            case 0:
                return "Buy $Token today";
            case 1:
                return "Buy $Token today";
            case 2:
                return "Buy $Token today";
            case 3:
                return "Buy $Token today";
            default:
                return "Buy $Token today";
        }
    };

    const Notification = () => {
        if (!notification.show) return null;

        const bgColor = {
            error: 'bg-red-500',
            success: 'bg-green-500',
            info: 'bg-blue-500'
        }[notification.type];

        return (
            <div className={`fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 max-w-sm`}>
                <div className="flex justify-between items-center">
                    <span>{notification.message}</span>
                    <button
                        onClick={() => setNotification({ ...notification, show: false })}
                        className="ml-4 text-white hover:text-gray-200"
                    >
                        <IoClose size={18} />
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 overflow-y-auto pt-20">
            <Notification />
            <div id='modal' className="relative w-full max-w-[min(90%,28rem)] bg-[#000414] font-atyp">
                <div className='text-white rounded-3xl border-2 border-primary shadow-lg p-6 max-h-140 overflow-y-auto bg-[#141F52]/30'>
                    <div id='top'>
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 text-primary text-xl border-2 border-primary bg-primary/[8%] rounded-lg w-8 h-8 flex items-center justify-center hover:bg-white/10"
                        >
                            <IoClose />
                        </button>
                        <h2 className="text-3xl font-bold mb-2">{getPageTitle()}</h2>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-[#DEE2F7]">Your Token Balance:</span>
                        <span className="font-semibold text-white">
                            {!walletAddress ? 'Connect wallet' : isLoadingTokenBalance ? 'Loading...' : `${parseFloat(userTokenBalance).toFixed(2)} Token`}
                        </span>
                    </div>

                    {/* Progress bar - show on all pages with current page indicator */}
                    <svg width="100%" height="40" viewBox="0 0 350 4" fill="none" xmlns="http://www.w3.org/2000/svg" className="max-w-full">
                        <g clipPath="url(#clip0_882_2203)">
                            <rect width="82.25" height="4" fill="#DEE2F7" fillOpacity={currentPage === 0 ? "1" : "0.16"} />
                            <rect x="90.25" width="82.25" height="4" fill="#DEE2F7" fillOpacity={currentPage === 1 ? "1" : "0.16"} />
                            <rect x="180.5" width="82.25" height="4" fill="#DEE2F7" fillOpacity={currentPage === 2 ? "1" : "0.16"} />
                            <rect x="270.75" width="82.25" height="4" fill="#DEE2F7" fillOpacity={currentPage === 3 ? "1" : "0.16"} />
                        </g>
                        <defs>
                            <clipPath id="clip0_882_2203">
                                <rect width="353" height="4" rx="2" fill="white" />
                            </clipPath>
                        </defs>
                    </svg>

                    {/* Render current page content */}
                    {currentPage === 0 && renderBuyPage()}
                    {currentPage === 1 && renderTermsPage()}
                    {currentPage === 2 && renderWalletConnectPage()}
                    {currentPage === 3 && renderConfirmationPage()}
                </div>
            </div>
        </div>
    );

};

export default SaleModal;