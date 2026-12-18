import { admit } from '../../../lib/admit';
export async function POST(request:Request) { return admit(request,'contribution'); }
