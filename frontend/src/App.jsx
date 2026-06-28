import React, { useEffect, useState } from 'react'
import { ethers } from 'ethers'

const PALDO_ADDRESS = import.meta.env.VITE_PALDO_ADDRESS || ''
const PAYMENT_TOKEN_ADDRESS = import.meta.env.VITE_PAYMENT_TOKEN_ADDRESS || ''
const PAYMENT_TOKEN_ABI = [
  'function approve(address,uint256) returns (bool)',
  'function allowance(address,address) view returns (uint256)',
  'function balanceOf(address) view returns (uint256)'
]
const PALDO_ABI = [
  'function price() view returns (uint256)',
  'function buy(uint256)',
  'function purchased(address) view returns (uint256)'
]

export default function App() {
  const [provider, setProvider] = useState(null)
  const [signer, setSigner] = useState(null)
  const [account, setAccount] = useState('')
  const [price, setPrice] = useState('')
  const [paymentAmount, setPaymentAmount] = useState('0.1')
  const [status, setStatus] = useState('Connect your wallet to continue.')

  useEffect(() => {
    if (!window.ethereum) {
      setStatus('Install MetaMask or a compatible wallet to continue.')
      return
    }

    const p = new ethers.BrowserProvider(window.ethereum)
    setProvider(p)

    window.ethereum.on('accountsChanged', (accounts) => {
      setAccount(accounts[0] || '')
      setSigner(null)
      setStatus(accounts[0] ? 'Wallet connected.' : 'Wallet disconnected.')
    })

    return () => window.ethereum.removeAllListeners?.('accountsChanged')
  }, [])

  useEffect(() => {
    if (!provider || !PALDO_ADDRESS) return
    loadPrice(provider)
  }, [provider])

  async function connect() {
    if (!window.ethereum) {
      setStatus('Install MetaMask or a compatible wallet to continue.')
      return
    }

    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' })
      setAccount(accounts[0] || '')
      const s = await provider.getSigner()
      setSigner(s)
      setStatus('Wallet connected.')
    } catch (err) {
      setStatus(err.message || 'Connection failed.')
    }
  }

  async function loadPrice(currentProvider = provider) {
    if (!currentProvider || !PALDO_ADDRESS) return

    try {
      const c = new ethers.Contract(PALDO_ADDRESS, PALDO_ABI, currentProvider)
      const p = await c.price()
      setPrice(ethers.formatUnits(p, 18))
      setStatus('Price loaded.')
    } catch (err) {
      setStatus(err.message || 'Unable to load price.')
    }
  }

  async function buy() {
    if (!window.ethereum) {
      setStatus('Install MetaMask or a compatible wallet to continue.')
      return
    }

    try {
      if (!signer) await connect()
      const paymentToken = new ethers.Contract(PAYMENT_TOKEN_ADDRESS, PAYMENT_TOKEN_ABI, signer)
      const amount = ethers.parseUnits(paymentAmount, 18)

      const approveTx = await paymentToken.approve(PALDO_ADDRESS, amount)
      setStatus('Approval submitted. Waiting for confirmation...')
      await approveTx.wait()

      const c = new ethers.Contract(PALDO_ADDRESS, PALDO_ABI, signer)
      const tx = await c.buy(amount)
      setStatus('Purchase submitted. Waiting for confirmation...')
      await tx.wait()
      setStatus('Purchase confirmed.')
    } catch (err) {
      setStatus(err.message || 'Purchase failed.')
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #071a3d 0%, #16325f 100%)', color: '#f7f8fb', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px 64px' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 28, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#5eead4', marginBottom: 6 }}>Paldo Marketplace</div>
            <h1 style={{ margin: 0, fontSize: 36 }}>Buy your next digital asset</h1>
          </div>
          <button onClick={connect} style={{ border: 'none', borderRadius: 999, padding: '10px 16px', background: '#5eead4', color: '#07111f', fontWeight: 700, cursor: 'pointer' }}>
            {account ? 'Connected' : 'Connect Wallet'}
          </button>
        </header>

        <section style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.9fr', gap: 24, marginBottom: 28 }}>
          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 24, padding: 24 }}>
            <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 10 }}>Featured Drop</div>
            <h2 style={{ margin: '0 0 10px', fontSize: 28 }}>Arc Genesis Pass</h2>
            <p style={{ margin: '0 0 16px', color: '#cbd5e1', lineHeight: 1.6 }}>Secure early access to premium launchpad allocations and community perks on the Arc testnet.</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button onClick={() => loadPrice(provider)} style={{ border: 'none', borderRadius: 999, padding: '10px 16px', background: '#2563eb', color: '#fff', cursor: 'pointer' }}>Refresh Price</button>
              <div style={{ padding: '10px 14px', borderRadius: 999, background: 'rgba(255,255,255,0.12)' }}>Price: {price || '—'} tokens / USDC</div>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 24, padding: 24 }}>
            <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#fbbf24', marginBottom: 10 }}>Purchase</div>
            <div style={{ marginBottom: 12 }}><strong>Wallet:</strong> {account || 'Not connected'}</div>
            <div style={{ marginBottom: 12 }}><strong>Status:</strong> {status}</div>
            <label style={{ display: 'block', marginBottom: 8, fontSize: 14, color: '#cbd5e1' }}>USDC amount</label>
            <input value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} style={{ width: '100%', padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(7,17,31,0.6)', color: '#fff', marginBottom: 12 }} />
            <button onClick={buy} style={{ width: '100%', border: 'none', borderRadius: 12, padding: '12px 16px', background: '#5eead4', color: '#07111f', fontWeight: 700, cursor: 'pointer' }}>Buy Now</button>
          </div>
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 28 }}>
          {[
            { title: 'Live Trading', value: '24/7' },
            { title: 'Verified Drops', value: '128+' },
            { title: 'Arc Network', value: 'Testnet' }
          ].map((item) => (
            <div key={item.title} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 20, padding: 20 }}>
              <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#93c5fd', marginBottom: 8 }}>{item.title}</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{item.value}</div>
            </div>
          ))}
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 28 }}>
          {[
            { name: 'Paldo Genesis Badge', desc: 'Early access plus staking perks', tag: 'New' },
            { name: 'Arc Meme Coin', desc: 'Community-driven meme token on Arc testnet', tag: 'Hot' },
            { name: 'Other Crypto Token', desc: 'Bundle of additional utility tokens for your wallet', tag: 'Rare' }
          ].map((item) => (
            <div key={item.name} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 20, padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <h3 style={{ margin: 0 }}>{item.name}</h3>
                <span style={{ background: '#2563eb', padding: '4px 8px', borderRadius: 999, fontSize: 12 }}>{item.tag}</span>
              </div>
              <p style={{ color: '#cbd5e1', margin: '0 0 10px', lineHeight: 1.5 }}>{item.desc}</p>
              <div style={{ color: '#5eead4', fontWeight: 700 }}>Available now</div>
            </div>
          ))}
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: 16, marginBottom: 28 }}>
          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 24, padding: 24 }}>
            <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#5eead4', marginBottom: 8 }}>Staking</div>
            <h3 style={{ margin: '0 0 8px', fontSize: 22 }}>Stake and earn</h3>
            <p style={{ color: '#cbd5e1', margin: '0 0 12px', lineHeight: 1.6 }}>
              Lock your Paldo assets to earn rewards and unlock exclusive marketplace perks.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button style={{ border: 'none', borderRadius: 999, padding: '10px 14px', background: '#2563eb', color: '#fff', cursor: 'pointer' }}>Stake Now</button>
              <button style={{ border: '1px solid rgba(255,255,255,0.2)', borderRadius: 999, padding: '10px 14px', background: 'transparent', color: '#fff', cursor: 'pointer' }}>View Pools</button>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 24, padding: 24 }}>
            <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#5eead4', marginBottom: 8 }}>Swap</div>
            <h3 style={{ margin: '0 0 8px', fontSize: 22 }}>Convert to USDC</h3>
            <p style={{ color: '#cbd5e1', margin: '0 0 12px', lineHeight: 1.6 }}>
              Swap testnet assets directly into USDC for fast purchases in the marketplace.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button style={{ border: 'none', borderRadius: 999, padding: '10px 14px', background: '#5eead4', color: '#071a3d', cursor: 'pointer' }}>Swap to USDC</button>
              <button style={{ border: '1px solid rgba(255,255,255,0.2)', borderRadius: 999, padding: '10px 14px', background: 'transparent', color: '#fff', cursor: 'pointer' }}>See Routes</button>
            </div>
          </div>
        </section>

        <section style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 24, padding: 24 }}>
          <div style={{ fontSize: 12, letterSpacing: '0.24em', textTransform: 'uppercase', color: '#5eead4', marginBottom: 8 }}>Circle Testnet USDC Faucet</div>
          <h3 style={{ margin: '0 0 8px', fontSize: 22 }}>Need testnet USDC?</h3>
          <p style={{ color: '#cbd5e1', margin: '0 0 12px', lineHeight: 1.6 }}>
            Use the Circle faucet to fund your wallet on the Arc testnet before purchasing assets or swapping in Paldo Marketplace.
          </p>
          <a href="https://faucet.circle.com/" target="_blank" rel="noreferrer" style={{ display: 'inline-block', padding: '10px 14px', borderRadius: 999, background: '#2563eb', color: '#fff', textDecoration: 'none', fontWeight: 700 }}>
            Open Circle Faucet
          </a>
        </section>
      </div>
    </div>
  )
}
