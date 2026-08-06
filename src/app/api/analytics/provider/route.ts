import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, addDoc } from 'firebase/firestore';

export async function POST(req: Request) {
   try {
       const body = await req.json();
       if (!body.providerId) return NextResponse.json({ error: 'Missing providerId' }, { status: 400 });
       
       if (db) {
         // Log RAW telemetry (Rule 3)
         await addDoc(collection(db, 'provider_metrics_raw'), {
             ...body,
             timestamp: Date.now(),
             userAgent: req.headers.get('user-agent') || 'unknown'
         });
       }
       return NextResponse.json({ success: true });
   } catch (e) {
       return NextResponse.json({ error: 'Internal error' }, { status: 500 });
   }
}
