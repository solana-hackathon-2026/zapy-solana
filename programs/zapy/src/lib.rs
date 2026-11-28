// Zapy: pay an invoice in USDC on Solana with one signature.
// The payment is split between the freelancer's payout wallet and tax wallet, and a receipt is saved
// on chain so the same invoice can never be paid twice.
use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

// Deployed on devnet from Solana Playground.
declare_id!("BZBgXsi8woRijDmjVzYXGNHCWpkeMkLLh8tpwNXXaroA");

/// USDC on devnet (Circle's devnet mint).
pub const USDC_MINT: &str = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
/// At most half of a payment can go to the tax wallet (basis points: 10_000 = 100%).
pub const MAX_TAX_BPS: u16 = 5_000;
pub const MAX_INVOICE_ID_LEN: usize = 32;

#[program]
pub mod zapy {
    use super::*;

    pub fn pay_invoice(ctx: Context<PayInvoice>, invoice_id: String, amount: u64, tax_bps: u16) -> Result<()> {
        // Security checks before any money moves.
        require!(!invoice_id.is_empty() && invoice_id.len() <= MAX_INVOICE_ID_LEN, ZapyError::BadInvoiceId);
        require!(amount > 0, ZapyError::ZeroAmount);
        require!(tax_bps <= MAX_TAX_BPS, ZapyError::TaxTooHigh);
        require_keys_neq!(ctx.accounts.payout_wallet.key(), ctx.accounts.tax_wallet.key(), ZapyError::SameWallet);

        // Integer math only, no rounding surprises: tax is rounded down, the rest goes to payout.
        let tax = u64::try_from((amount as u128) * (tax_bps as u128) / 10_000).map_err(|_| ZapyError::Overflow)?;
        let payout = amount.checked_sub(tax).ok_or(ZapyError::Overflow)?;

        let accounts = &ctx.accounts;
        send(accounts, accounts.payout_token.to_account_info(), payout)?;
        if tax > 0 {
            send(accounts, accounts.tax_token.to_account_info(), tax)?;
        }

        let receipt = &mut ctx.accounts.receipt;
        receipt.invoice_id = invoice_id.clone();
        receipt.payer = ctx.accounts.payer.key();
        receipt.payout_wallet = ctx.accounts.payout_wallet.key();
        receipt.tax_wallet = ctx.accounts.tax_wallet.key();
        receipt.amount = amount;
        receipt.tax = tax;
        receipt.paid_at = Clock::get()?.unix_timestamp;
        receipt.bump = ctx.bumps.receipt;

        emit!(InvoicePaid { invoice_id, payer: receipt.payer, payout_wallet: receipt.payout_wallet, amount, tax });
        Ok(())
    }
}

/// Moves USDC from the payer to one of the freelancer's token accounts. Only the payer can sign it.
fn send<'info>(accounts: &PayInvoice<'info>, to: AccountInfo<'info>, amount: u64) -> Result<()> {
    let cpi = CpiContext::new(
        accounts.token_program.to_account_info(),
        Transfer {
            from: accounts.payer_token.to_account_info(),
            to,
            authority: accounts.payer.to_account_info(),
        },
    );
    token::transfer(cpi, amount)
}

#[derive(Accounts)]
#[instruction(invoice_id: String)]
pub struct PayInvoice<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    /// Only real devnet USDC is accepted.
    #[account(constraint = mint.key().to_string() == USDC_MINT @ ZapyError::WrongMint)]
    pub mint: Account<'info, Mint>,

    /// The payer's USDC account. Must belong to the payer.
    #[account(mut, token::mint = mint, token::authority = payer)]
    pub payer_token: Account<'info, TokenAccount>,

    /// CHECK: only its address is used, to check who owns `payout_token`.
    pub payout_wallet: UncheckedAccount<'info>,
    /// CHECK: only its address is used, to check who owns `tax_token`.
    pub tax_wallet: UncheckedAccount<'info>,

    /// USDC account of the payout wallet. Money can only land in an account the payout wallet owns.
    #[account(mut, token::mint = mint, token::authority = payout_wallet)]
    pub payout_token: Account<'info, TokenAccount>,

    /// USDC account of the tax wallet.
    #[account(mut, token::mint = mint, token::authority = tax_wallet)]
    pub tax_token: Account<'info, TokenAccount>,

    /// One receipt per invoice and payout wallet: paying the same invoice twice fails here.
    #[account(
        init,
        payer = payer,
        space = 8 + Receipt::INIT_SPACE,
        seeds = [b"receipt", payout_wallet.key().as_ref(), invoice_id.as_bytes()],
        bump
    )]
    pub receipt: Account<'info, Receipt>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct Receipt {
    #[max_len(32)]
    pub invoice_id: String,
    pub payer: Pubkey,
    pub payout_wallet: Pubkey,
    pub tax_wallet: Pubkey,
    pub amount: u64,
    pub tax: u64,
    pub paid_at: i64,
    pub bump: u8,
}

#[event]
pub struct InvoicePaid {
    pub invoice_id: String,
    pub payer: Pubkey,
    pub payout_wallet: Pubkey,
    pub amount: u64,
    pub tax: u64,
}

#[error_code]
pub enum ZapyError {
    #[msg("Invoice id must be 1 to 32 characters")]
    BadInvoiceId,
    #[msg("Amount must be more than zero")]
    ZeroAmount,
    #[msg("Tax share can be at most 50%")]
    TaxTooHigh,
    #[msg("Payout and tax wallets must be different")]
    SameWallet,
    #[msg("Only devnet USDC is accepted")]
    WrongMint,
    #[msg("Amount is too large")]
    Overflow,
}
