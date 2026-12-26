'use client'
import ForgotPasswordForm from '@/components/authComponents/FogotPasswordForm';
import MovingCards from '@/components/common/MovingCards';
import React from 'react';

const Page = () => {
    return (
        <div className="relative p-6 bg-white z-1 sm:p-0">
            <div className="relative flex flex-col justify-center w-full h-screen lg:flex-row sm:p-0">
                <MovingCards />
                {/* Login form */}
                <ForgotPasswordForm />
            </div>
        </div>
    );
};

export default Page;