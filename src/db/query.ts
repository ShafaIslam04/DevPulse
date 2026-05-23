import { pool } from "./index";
export const db ={
    query : (text: string , params : unknown[] = [])=>pool.query(text,params)
}