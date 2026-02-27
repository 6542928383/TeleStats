import axios from 'axios';
import * as cheerio from 'cheerio';

async function test() {
  const url = 'https://t.me/s/telegram';
  const response = await axios.get(url);
  const $ = cheerio.load(response.data);
  
  const title = $('.tgme_channel_info_header_title span[dir="auto"]').text().trim();
  console.log('Title:', title);
  
  const subs = $('.tgme_channel_info_counters .tgme_channel_info_counter').first().find('.counter_value').text().trim();
  console.log('Subs:', subs);
}

test();
