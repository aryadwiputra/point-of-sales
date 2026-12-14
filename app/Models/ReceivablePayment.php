<?php

namespace App\Models;

use App\Enums\PaymentApprovalStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ReceivablePayment extends Model
{
    use HasFactory;

    protected $fillable = [
        'receivable_id',
        'paid_at',
        'amount',
        'method',
        'bank_account_id',
        'user_id',
        'note',
        'approval_status',
        'approved_by',
        'approved_at',
        'approval_note',
    ];

    protected $casts = [
        'paid_at' => 'date',
        'amount' => 'float',
        'approved_at' => 'datetime',
        'approval_status' => PaymentApprovalStatus::class,
    ];

    public function receivable()
    {
        return $this->belongsTo(Receivable::class);
    }

    public function bankAccount()
    {
        return $this->belongsTo(BankAccount::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Only recorded payments count towards the receivable balance.
     */
    public function scopeApplied($query)
    {
        return $query->where('approval_status', PaymentApprovalStatus::Approved->value);
    }

    public function isPending(): bool
    {
        return $this->approval_status === PaymentApprovalStatus::Pending;
    }
}
