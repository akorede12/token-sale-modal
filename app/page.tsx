"use client"
import arrowSquareOut from "@/public/ArrowSquareOut.svg"
import Image from "next/image";
import SaleModal from '@/components/SaleModal';
import { useState } from "react";

export default function Home() {
  const [saleModal, setSaleModal] = useState(false)


  return (
    <div className="flex min-h-screen justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full  py-32 px-16 bg-white dark:bg-black sm:items-start">

        {saleModal && <SaleModal onClose={() => setSaleModal(false)} />}

        <button
          onClick={() => setSaleModal(true)}
          className={`bg-white mx-auto rounded-full flex px-5 py-2.5 gap-2.5 justify-center cursor-pointer text-black  dark:text-black text-sm font-bold font-atyp`}
        >
          <p>BUY $TOKEN</p>
          {/* <Image
            src={arrowSquareOut}
            alt='arrow'
            className='w-5 mb-1 text-black dark:text-black'
          /> */}
        </button>
      </main>
    </div>
  );
}
