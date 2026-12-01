package com.google.android.gms.tasks;

public abstract class Task<TResult> {
    public abstract <X extends Throwable> TResult getResult(Class<X> exceptionType) throws X;

    public Task<TResult> addOnCompleteListener(OnCompleteListener<TResult> listener) {
        return this;
    }
}
