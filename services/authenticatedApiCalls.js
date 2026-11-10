'use server'
import { auth0 } from '../lib/auth0';
import { redirect } from 'next/navigation';

// Auth0 v4 returns { token }; keep the v3 { accessToken } shape the functions below rely on
async function getAccessToken() {
  const { token } = await auth0.getAccessToken();
  return { accessToken: token };
}

async function getSession() {
  return auth0.getSession();
}

// Server actions can only return plain data to the client, never a Response/NextResponse.
// Returns the parsed JSON body, or null when there is none (e.g. 204 No Content from a DELETE).
async function readJsonBody(response) {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export async function getData(apiUrl) {
  try {
    const { accessToken } = await getAccessToken();
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json'
      },
      credentials: 'include'
    });

    if (!response.ok) {
      if (response.status === 401) {
        return null;
      }
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    if (error.name === 'AccessTokenError') {
      console.error('AccessTokenError:', error);
      return null;
    }
    console.error('Error fetching data:', error);
    throw error;
  }
}

export async function getDataWithParams(apiUrl, key, params) {
  console.log('getDataWithParams', apiUrl, key, params);
  const accessToken = await getAccessToken();
  let urlWithParams = new URL(apiUrl);
  await params.forEach(date => urlWithParams.searchParams.append(key, date));

  const response = await fetch(urlWithParams, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken.accessToken}`,
      'Accept': 'application/json'
    },
    credentials: 'include'
  });
  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }
  const result = await response.json();
  return result;
}

export async function getDataNoUserId(apiUrl) {
  const accessToken = await getAccessToken();

  const response = await fetch(apiUrl, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken.accessToken}`,
      'Accept': 'application/json'
    },
    credentials: 'include'
  });
  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
}
  const result = await response.json();
  return result;
}

export async function postOrPatchData(apiUrl, method, body) {
  const accessToken = await getAccessToken();
  const stringifiedBody = JSON.stringify(body);

  const response = await fetch(apiUrl, {
    method: method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken.accessToken}`,
      'Accept': 'application/json'
    },
    credentials: 'include',
    body: stringifiedBody,
  });

  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }
  const result = await response.json();
  return result;
}

export async function postProfilePic(apiUrl, body) {
  try {
    const { accessToken } = await getAccessToken();
    console.log('Uploading to:', apiUrl);  // Debug log

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
      credentials: 'include',
      body: body,
    });

    console.log('Response status:', response.status);  // Debug log

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error response:', errorText);  // Debug log
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    
    try {
      const result = await response.json();
      return result;
    } catch (error) {
      if (error instanceof SyntaxError) {
        return null;
      }
      throw error;
    }
  } catch (error) {
    console.error('Upload error:', error);  // Debug log
    throw error;
  }
}

export async function patchData(apiUrl) {
  const accessToken = await getAccessToken();

  const response = await fetch(apiUrl, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken.accessToken}`,
      'Accept': 'application/json',
    },
    credentials: 'include'
  });
  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
}
  return readJsonBody(response);
}

export async function deleteData(apiUrl) {
  const accessToken = await getAccessToken();

  const response = await fetch(apiUrl, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${accessToken.accessToken}`,
    }
  });
  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
}
  return readJsonBody(response);
}

export async function navigate(url) {
  redirect(url)
}

export async function getSessionId() {
  const session = await getSession();
  return session.user.sub;
}

export async function postSchedule(body) {
  const accessToken = await getAccessToken();

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/schedule`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken.accessToken}`,
      'Accept': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }
  const result = await response.json();
  return result;
}

export const handleVerify = async (email, profileId) => {
  const accessToken = await getAccessToken();

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/verify-email/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken.accessToken}`,
      'Accept': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ email: email, user_id: profileId }),
  });

  const result = await response.json();
  return result;
};