<?php header('Content-Type: text/plain; charset=utf-8');
echo PHP_VERSION,"\ncurl ",(int)function_exists('curl_init')," mb ",(int)function_exists('mb_substr')," json ",(int)function_exists('json_encode'),"\n";
$c=curl_init('https://eqlfwyjiivmluqawftyk.supabase.co/rest/v1/blog_articles?select=slug');curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>1,CURLOPT_TIMEOUT=>6,CURLOPT_HTTPHEADER=>['apikey: sb_publishable_tspSXklIt1xrPpd0tUFMCw_81G-xfL9']]);
$t=microtime(true);$r=curl_exec($c);echo curl_getinfo($c,CURLINFO_HTTP_CODE),' ',curl_error($c),' ',round((microtime(true)-$t)*1000),"ms ",substr($r,0,300),"\n";
$d=__DIR__.'/blog/.essai';echo 'ecriture ',(int)@file_put_contents($d,'x'),"\n";@unlink($d);
