import React, { useEffect, useState } from 'react';
import UserList from './UserList';
import TransactionList from './TransactionList';

function parseTwiMLMessage(twimlText: string): string {
    const m = twimlText.match(/<Message[^>]*>([\s\S]*?)<\/Message>/i);
    if (m && m[1]) return m[1].trim();
    return twimlText;
}

function parseBalanceFromTwiML(twiml: string): number | null {
    const m = twiml.match(/([0-9]+(?:\.[0-9]+)?)/);
    if (!m) return null;
    return Number(m[1]);
}

const Dashboard: React.FC = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [transactions, setTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<string>('');
    const [phoneInput, setPhoneInput] = useState<string>('+14155550000');
    const [balanceResp, setBalanceResp] = useState<string>('');
    const [createResp, setCreateResp] = useState<string>('');
    const [sendFrom, setSendFrom] = useState<string>('+14155550000');
    const [sendTo, setSendTo] = useState<string>('+14155550001');
    const [sendAmount, setSendAmount] = useState<number>(1);
    const [sendResp, setSendResp] = useState<string>('');
    const [refreshKey, setRefreshKey] = useState<number>(0);

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshKey]);

    const fetchData = async () => {
        setLoading(true);
        setStatus('Loading…');
        try {
            const [uRes, tRes] = await Promise.all([fetch('/api/users'), fetch('/api/transactions')]);
            const [ujson, tjson] = await Promise.all([uRes.json(), tRes.json()]);
            setUsers(Array.isArray(ujson) ? ujson : []);
            setTransactions(Array.isArray(tjson) ? tjson : []);
            setStatus('Updated ' + new Date().toLocaleTimeString());
        } catch (err) {
            console.error('Dashboard load error', err);
            setStatus('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    async function callWebhook(bodyText: string, fromPhone: string) {
        const params = new URLSearchParams();
        params.append('Body', bodyText);
        // ensure we send the raw number without "whatsapp:" prefix to match backend expectations
        const normalized = fromPhone.startsWith('whatsapp:') ? fromPhone.replace(/^whatsapp:/, '') : fromPhone;
        params.append('From', `whatsapp:${normalized}`);
        const resp = await fetch('/webhook', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString()
        });
        const text = await resp.text();
        return parseTwiMLMessage(text);
    }

    const handleCreateWallet = async () => {
        setCreateResp('Working...');
        try {
            const msg = await callWebhook('create wallet', phoneInput);
            setCreateResp(msg);
            setRefreshKey((k) => k + 1);
        } catch (e) {
            console.error(e);
            setCreateResp('Failed to create wallet');
        }
    };

    const handleCheckBalance = async () => {
        setBalanceResp('Checking...');
        try {
            const msg = await callWebhook('balance', phoneInput);
            setBalanceResp(msg);
        } catch (e) {
            console.error(e);
            setBalanceResp('Failed to fetch balance');
        }
    };

    const handleSend = async () => {
        setSendResp('Sending...');
        try {
            const recipient = sendTo.trim();
            const body = `send ${sendAmount} apt to ${recipient}`;
            const msg = await callWebhook(body, sendFrom);
            setSendResp(msg);
            setRefreshKey((k) => k + 1);
        } catch (e) {
            console.error(e);
            setSendResp('Failed to send');
        }
    };

    const handleRefresh = () => setRefreshKey((k) => k + 1);

    return (
        <div style={{ background: '#f6f8fa', minHeight: '100vh', padding: 40, fontFamily: 'system-ui, Arial' }}>
            <div style={{ maxWidth: 1100, margin: '0 auto' }}>
                <h1>ChatterPay Dashboard</h1>

                <div style={{ marginBottom: 12 }}>
                    <button onClick={handleRefresh} disabled={loading} style={{ marginRight: 8 }}>
                        {loading ? 'Refreshing…' : 'Refresh'}
                    </button>
                    <span style={{ color: '#666' }}>{status}</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: 20 }}>
                    <div>
                        <div className="panel" style={{ marginBottom: 12 }}>
                            <h2>Quick actions</h2>

                            <div style={{ marginBottom: 8 }}>
                                <label style={{ fontSize: 13 }}>Phone (for create/balance)</label><br />
                                <input value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 6 }} />
                            </div>

                            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                                <button onClick={handleCreateWallet}>Create Wallet</button>
                                <button onClick={handleCheckBalance}>Check Balance</button>
                            </div>

                            <div style={{ fontSize: 13, color: '#111' }}>
                                {createResp && <div><strong>Result:</strong> <div style={{ whiteSpace: 'pre-wrap' }}>{createResp}</div></div>}
                                {balanceResp && <div style={{ marginTop: 8 }}><strong>Balance:</strong> <div style={{ whiteSpace: 'pre-wrap' }}>{balanceResp}</div></div>}
                            </div>
                        </div>

                        <div className="panel" style={{ marginBottom: 12 }}>
                            <h2>Send APT</h2>

                            <div style={{ marginBottom: 8 }}>
                                <label style={{ fontSize: 13 }}>From (sender)</label>
                                <input value={sendFrom} onChange={(e) => setSendFrom(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 6 }} />
                            </div>

                            <div style={{ marginBottom: 8 }}>
                                <label style={{ fontSize: 13 }}>To (phone or address)</label>
                                <input value={sendTo} onChange={(e) => setSendTo(e.target.value)} placeholder="+1415... or 0x..." style={{ width: '100%', padding: 8, marginTop: 6 }} />
                            </div>

                            <div style={{ marginBottom: 12 }}>
                                <label style={{ fontSize: 13 }}>Amount (APT)</label>
                                <input type="number" step="0.00000001" value={sendAmount} onChange={(e) => setSendAmount(Number(e.target.value))} style={{ width: '100%', padding: 8, marginTop: 6 }} />
                            </div>

                            <div style={{ display: 'flex', gap: 8 }}>
                                <button onClick={handleSend}>Send</button>
                                <button onClick={() => { setSendFrom('+14155550000'); setSendTo('+14155550001'); setSendAmount(1); }}>Fill test</button>
                            </div>

                            {sendResp && <div style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}><strong>Send:</strong> {sendResp}</div>}
                        </div>
                    </div>

                    <div>
                        <div className="panel" style={{ marginBottom: 12 }}>
                            <h2>Users</h2>
                            <UserList users={users} />
                        </div>

                        <div className="panel">
                            <h2>Transactions</h2>
                            <TransactionList transactions={transactions} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;